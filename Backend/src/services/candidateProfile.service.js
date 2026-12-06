const { CandidateProfile, EXPERIENCE_RANGES } = require('../models/candidateProfile.model');
const { Application } = require('../models/application.model');
const AppError = require('../utils/AppError');
const { saveCvFile, getCvFileStream, deleteCvFile } = require('../utils/fileStorage');

const computeProfileCompletion = (profile) => {
  if (!profile) return false;

  const hasPhone = typeof profile.phoneNumber === 'string' && profile.phoneNumber.trim().length > 0;
  const hasCity = typeof profile.location?.city === 'string' && profile.location.city.trim().length > 0;
  const hasCountry = typeof profile.location?.country === 'string' && profile.location.country.trim().length > 0;
  const hasTitle = typeof profile.primaryJobTitle === 'string' && profile.primaryJobTitle.trim().length > 0;
  const hasExperience = EXPERIENCE_RANGES.includes(profile.experienceRange);
  const hasSkills = Array.isArray(profile.skills) && profile.skills.length >= 1;
  const hasCv = Boolean(profile.cv && profile.cv.storageKey);

  return hasPhone && hasCity && hasCountry && hasTitle && hasExperience && hasSkills && hasCv;
};

const resolveCompletionState = (profile, wasComplete, existingCompletedAt) => {
  const isProfileComplete = computeProfileCompletion(profile);

  if (isProfileComplete) {
    return {
      isProfileComplete: true,
      profileCompletedAt: wasComplete && existingCompletedAt ? existingCompletedAt : new Date(),
    };
  }

  return {
    isProfileComplete: false,
    profileCompletedAt: null,
  };
};

const createProfile = async (userId, payload) => {
  const existing = await CandidateProfile.findOne({ user: userId }).lean();
  if (existing) {
    throw new AppError('Candidate profile already exists. Use PATCH to update it.', 409);
  }

  try {
    const profile = await CandidateProfile.create({
      user: userId,
      phoneNumber: payload.phoneNumber,
      location: payload.location,
      primaryJobTitle: payload.primaryJobTitle,
      experienceRange: payload.experienceRange,
      skills: payload.skills,
      linkedinUrl: payload.linkedinUrl,
      websiteUrl: payload.websiteUrl,
      cv: null,
      isProfileComplete: false,
      profileCompletedAt: null,
    });

    return profile.toJSON();
  } catch (error) {
    if (error && error.code === 11000) {
      throw new AppError('Candidate profile already exists. Use PATCH to update it.', 409);
    }
    throw error;
  }
};

const getProfileByUserId = async (userId) => {
  const profile = await CandidateProfile.findOne({ user: userId });
  if (!profile) {
    throw new AppError('Candidate profile not found.', 404);
  }

  return profile.toJSON();
};

const updateProfile = async (userId, updates) => {
  const profile = await CandidateProfile.findOne({ user: userId });
  if (!profile) {
    throw new AppError('Candidate profile not found. Create a profile first.', 404);
  }

  const wasComplete = Boolean(profile.isProfileComplete);
  const existingCompletedAt = profile.profileCompletedAt;

  if (updates.phoneNumber !== undefined) profile.phoneNumber = updates.phoneNumber;
  if (updates.primaryJobTitle !== undefined) profile.primaryJobTitle = updates.primaryJobTitle;
  if (updates.experienceRange !== undefined) profile.experienceRange = updates.experienceRange;
  if (updates.skills !== undefined) profile.skills = updates.skills;
  if (updates.linkedinUrl !== undefined) profile.linkedinUrl = updates.linkedinUrl;
  if (updates.websiteUrl !== undefined) profile.websiteUrl = updates.websiteUrl;

  if (updates.location) {
    if (updates.location.city !== undefined) profile.location.city = updates.location.city;
    if (updates.location.country !== undefined) profile.location.country = updates.location.country;
  }

  const completion = resolveCompletionState(profile, wasComplete, existingCompletedAt);
  profile.isProfileComplete = completion.isProfileComplete;
  profile.profileCompletedAt = completion.profileCompletedAt;

  await profile.save();
  return profile.toJSON();
};

const uploadProfileCv = async (userId, validatedCv) => {
  const existing = await CandidateProfile.findOne({ user: userId }).lean();
  if (!existing) {
    throw new AppError('Candidate profile not found. Create your profile before uploading a CV.', 404);
  }

  const { storageKey, storageProvider } = await saveCvFile({
    userId,
    buffer: validatedCv.buffer,
    extension: validatedCv.extension,
  });

  const newCv = {
    originalName: validatedCv.originalName,
    storageKey,
    storageProvider,
    mimeType: validatedCv.mimeType,
    sizeBytes: validatedCv.sizeBytes,
    uploadedAt: new Date(),
    parseStatus: 'pending',
  };

  const completion = resolveCompletionState(
    { ...existing, cv: newCv },
    Boolean(existing.isProfileComplete),
    existing.profileCompletedAt
  );

  let previousDoc;
  try {
    // Atomic replacement returning the exact pre-update document prevents concurrent
    // CV uploads from deleting a file that is now active.
    previousDoc = await CandidateProfile.findOneAndUpdate(
      { user: userId },
      {
        $set: {
          cv: newCv,
          isProfileComplete: completion.isProfileComplete,
          profileCompletedAt: completion.profileCompletedAt,
        },
      },
      { returnDocument: 'before', runValidators: true }
    ).lean();
  } catch (error) {
    await deleteCvFile(storageKey).catch(() => {});
    throw error;
  }

  if (!previousDoc) {
    await deleteCvFile(storageKey).catch(() => {});
    throw new AppError('Candidate profile not found.', 404);
  }

  const replacedStorageKey = previousDoc.cv && previousDoc.cv.storageKey;
  if (replacedStorageKey && replacedStorageKey !== storageKey) {
    // Preserve CV files referenced by existing job applications so historical snapshots remain intact.
    const isReferencedByApplication = await Application.exists({
      candidateUser: userId,
      'candidateSnapshot.cv.storageKey': replacedStorageKey,
    });

    if (!isReferencedByApplication) {
      await deleteCvFile(replacedStorageKey).catch(() => {});
    }
  }

  const updatedProfile = await CandidateProfile.findOne({ user: userId });
  return updatedProfile.toJSON();
};

const getProfileCvDownload = async (userId) => {
  const profile = await CandidateProfile.findOne({ user: userId }).lean();
  if (!profile) {
    throw new AppError('Candidate profile not found.', 404);
  }

  if (!profile.cv || !profile.cv.storageKey) {
    throw new AppError('No CV has been uploaded for this profile.', 404);
  }

  const stream = await getCvFileStream(profile.cv.storageKey);

  return {
    stream,
    originalName: profile.cv.originalName,
    mimeType: profile.cv.mimeType,
    sizeBytes: profile.cv.sizeBytes,
  };
};

const getProfileCompletionStatus = async (userId) => {
  const doc = await CandidateProfile.findOne({ user: userId })
    .select('isProfileComplete')
    .lean();

  return Boolean(doc && doc.isProfileComplete);
};

module.exports = {
  computeProfileCompletion,
  createProfile,
  getProfileByUserId,
  updateProfile,
  uploadProfileCv,
  getProfileCvDownload,
  getProfileCompletionStatus,
};
