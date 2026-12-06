const mongoose = require('mongoose');
const { CompanyProfile, COMPANY_SIZES, LOGO_MIME_TYPES } = require('../models/companyProfile.model');
const AppError = require('../utils/AppError');
const { saveLogoFile, getLogoFileStream, deleteLogoFile } = require('../utils/fileStorage');

const computeCompanyProfileCompletion = (profile) => {
  if (!profile) return false;

  const hasName = typeof profile.companyName === 'string' && profile.companyName.trim().length > 0;
  const hasIndustry = typeof profile.industry === 'string' && profile.industry.trim().length > 0;
  const hasSize = COMPANY_SIZES.includes(profile.companySize);
  const hasCity = typeof profile.location?.city === 'string' && profile.location.city.trim().length > 0;
  const hasCountry = typeof profile.location?.country === 'string' && profile.location.country.trim().length > 0;
  const hasDescription = typeof profile.description === 'string' && profile.description.trim().length > 0;

  return hasName && hasIndustry && hasSize && hasCity && hasCountry && hasDescription;
};

const createCompanyProfile = async (userId, payload) => {
  const existing = await CompanyProfile.findOne({ user: userId }).lean();
  if (existing) {
    throw new AppError('Company profile already exists. Use PATCH to update it.', 409);
  }

  const isProfileComplete = computeCompanyProfileCompletion(payload);

  try {
    const profile = await CompanyProfile.create({
      user: userId,
      companyName: payload.companyName,
      industry: payload.industry,
      companySize: payload.companySize,
      location: payload.location,
      description: payload.description,
      websiteUrl: payload.websiteUrl,
      linkedinUrl: payload.linkedinUrl,
      contactEmail: payload.contactEmail,
      contactPhone: payload.contactPhone,
      logo: null,
      isProfileComplete,
    });

    return profile.toJSON();
  } catch (error) {
    if (error && error.code === 11000) {
      throw new AppError('Company profile already exists. Use PATCH to update it.', 409);
    }
    throw error;
  }
};

const getCompanyProfileByUserId = async (userId) => {
  const profile = await CompanyProfile.findOne({ user: userId });
  if (!profile) {
    throw new AppError('Company profile not found.', 404);
  }

  return profile.toJSON();
};

const updateCompanyProfile = async (userId, updates) => {
  const profile = await CompanyProfile.findOne({ user: userId });
  if (!profile) {
    throw new AppError('Company profile not found. Create a profile first.', 404);
  }

  if (updates.companyName !== undefined) profile.companyName = updates.companyName;
  if (updates.industry !== undefined) profile.industry = updates.industry;
  if (updates.companySize !== undefined) profile.companySize = updates.companySize;
  if (updates.description !== undefined) profile.description = updates.description;
  if (updates.websiteUrl !== undefined) profile.websiteUrl = updates.websiteUrl;
  if (updates.linkedinUrl !== undefined) profile.linkedinUrl = updates.linkedinUrl;
  if (updates.contactEmail !== undefined) profile.contactEmail = updates.contactEmail;
  if (updates.contactPhone !== undefined) profile.contactPhone = updates.contactPhone;

  if (updates.location) {
    if (updates.location.city !== undefined) profile.location.city = updates.location.city;
    if (updates.location.country !== undefined) profile.location.country = updates.location.country;
  }

  profile.isProfileComplete = computeCompanyProfileCompletion(profile);

  await profile.save();
  return profile.toJSON();
};

const uploadCompanyLogo = async (userId, validatedLogo) => {
  const existing = await CompanyProfile.findOne({ user: userId }).lean();
  if (!existing) {
    throw new AppError('Company profile not found. Create your company profile before uploading a logo.', 404);
  }

  const { storageKey, storageProvider } = await saveLogoFile({
    userId,
    buffer: validatedLogo.buffer,
    extension: validatedLogo.extension,
  });

  const newLogo = {
    originalName: validatedLogo.originalName,
    storageKey,
    storageProvider,
    mimeType: validatedLogo.mimeType,
    sizeBytes: validatedLogo.sizeBytes,
    uploadedAt: new Date(),
  };

  let previousDoc;
  try {
    // Atomic replacement returning the exact pre-update document ensures concurrent
    // uploads only delete the replaced file and never delete the active logo.
    previousDoc = await CompanyProfile.findOneAndUpdate(
      { user: userId },
      { $set: { logo: newLogo } },
      { returnDocument: 'before', runValidators: true }
    ).lean();
  } catch (error) {
    await deleteLogoFile(storageKey).catch(() => {});
    throw error;
  }

  if (!previousDoc) {
    await deleteLogoFile(storageKey).catch(() => {});
    throw new AppError('Company profile not found.', 404);
  }

  const replacedStorageKey = previousDoc.logo && previousDoc.logo.storageKey;
  if (replacedStorageKey && replacedStorageKey !== storageKey) {
    await deleteLogoFile(replacedStorageKey).catch(() => {});
  }

  const updatedProfile = await CompanyProfile.findOne({ user: userId });
  return updatedProfile.toJSON();
};

const getCompanyLogoDownload = async (userId) => {
  const profile = await CompanyProfile.findOne({ user: userId }).select('logo').lean();
  if (!profile) {
    throw new AppError('Company profile not found.', 404);
  }

  if (!profile.logo || !profile.logo.storageKey) {
    throw new AppError('Company logo not found.', 404);
  }

  if (!LOGO_MIME_TYPES.includes(profile.logo.mimeType)) {
    throw new AppError('Unsupported company logo format.', 400);
  }

  const stream = await getLogoFileStream(profile.logo.storageKey);

  return {
    stream,
    originalName: profile.logo.originalName,
    mimeType: profile.logo.mimeType,
    sizeBytes: profile.logo.sizeBytes,
  };
};

const getPublicCompanyLogoDownload = async (companyId) => {
  if (!mongoose.isValidObjectId(companyId)) {
    throw new AppError('Invalid company identifier.', 400);
  }

  const profile = await CompanyProfile.findById(companyId).lean();
  if (!profile) {
    throw new AppError('Company profile not found.', 404);
  }

  if (!profile.logo || !profile.logo.storageKey) {
    throw new AppError('Company logo not found.', 404);
  }

  if (!LOGO_MIME_TYPES.includes(profile.logo.mimeType)) {
    throw new AppError('Unsupported company logo format.', 400);
  }

  const stream = await getLogoFileStream(profile.logo.storageKey);

  return {
    stream,
    originalName: profile.logo.originalName,
    mimeType: profile.logo.mimeType,
    sizeBytes: profile.logo.sizeBytes,
  };
};

const deleteCompanyLogo = async (userId) => {
  const existing = await CompanyProfile.findOne({ user: userId }).lean();
  if (!existing) {
    throw new AppError('Company profile not found.', 404);
  }

  if (!existing.logo || !existing.logo.storageKey) {
    throw new AppError('Company logo not found.', 404);
  }

  const previousDoc = await CompanyProfile.findOneAndUpdate(
    { user: userId, 'logo.storageKey': { $ne: null } },
    { $set: { logo: null } },
    { returnDocument: 'before' }
  ).lean();

  if (!previousDoc || !previousDoc.logo || !previousDoc.logo.storageKey) {
    throw new AppError('Company logo not found.', 404);
  }

  await deleteLogoFile(previousDoc.logo.storageKey).catch(() => {});

  const updatedProfile = await CompanyProfile.findOne({ user: userId });
  return updatedProfile.toJSON();
};

module.exports = {
  computeCompanyProfileCompletion,
  createCompanyProfile,
  getCompanyProfileByUserId,
  updateCompanyProfile,
  uploadCompanyLogo,
  getCompanyLogoDownload,
  getPublicCompanyLogoDownload,
  deleteCompanyLogo,
};
