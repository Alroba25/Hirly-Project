const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const AppError = require('./AppError');

// Local disk storage is for development only. Production deployments should
// swap this module's implementation to private object storage (S3 / R2 / GCS).
const CV_STORAGE_ROOT = path.resolve(__dirname, '../../uploads/cvs');
const LOGO_STORAGE_ROOT = path.resolve(__dirname, '../../uploads/logos');
const VIDEO_STORAGE_ROOT = path.resolve(__dirname, '../../uploads/interviews');
const SAFE_USER_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
const ALLOWED_CV_EXTENSIONS = new Set(['.pdf', '.doc', '.docx']);
const ALLOWED_LOGO_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const ALLOWED_VIDEO_EXTENSIONS = new Set(['.mp4', '.webm', '.mov']);

const resolveSafePathInRoot = (rootDir, storageKey) => {
  if (typeof storageKey !== 'string' || !storageKey.trim() || storageKey.includes('\0')) {
    throw new AppError('Invalid storage key.', 400);
  }

  const normalizedKey = storageKey.replace(/\\/g, '/');
  const resolved = path.resolve(rootDir, normalizedKey);

  if (!resolved.startsWith(`${rootDir}${path.sep}`)) {
    throw new AppError('Invalid file storage path.', 400);
  }

  return resolved;
};

const saveFileInRoot = async ({ rootDir, allowedExtensions, userId, buffer, extension }) => {
  const safeUserId = String(userId);
  const safeExt = String(extension).toLowerCase();

  if (!SAFE_USER_ID_REGEX.test(safeUserId)) {
    throw new AppError('Invalid user identifier for file storage.', 400);
  }

  if (!allowedExtensions.has(safeExt)) {
    throw new AppError('Unsupported file extension.', 400);
  }

  const fileName = `${crypto.randomUUID()}${safeExt}`;
  const storageKey = `${safeUserId}/${fileName}`;
  const fullPath = resolveSafePathInRoot(rootDir, storageKey);

  await fsp.mkdir(path.dirname(fullPath), { recursive: true });
  await fsp.writeFile(fullPath, buffer, { flag: 'wx' });

  return {
    storageKey,
    storageProvider: 'local',
  };
};

const getFileStreamInRoot = async (rootDir, storageKey, notFoundMessage) => {
  const fullPath = resolveSafePathInRoot(rootDir, storageKey);

  try {
    await fsp.access(fullPath, fs.constants.R_OK);
  } catch {
    throw new AppError(notFoundMessage, 404);
  }

  return fs.createReadStream(fullPath);
};

const deleteFileInRoot = async (rootDir, storageKey) => {
  if (!storageKey) return;

  const fullPath = resolveSafePathInRoot(rootDir, storageKey);

  try {
    await fsp.unlink(fullPath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }
};

// CV Storage helpers (existing API preserved)
const resolveSafePath = (storageKey) => resolveSafePathInRoot(CV_STORAGE_ROOT, storageKey);

const saveCvFile = ({ userId, buffer, extension }) =>
  saveFileInRoot({
    rootDir: CV_STORAGE_ROOT,
    allowedExtensions: ALLOWED_CV_EXTENSIONS,
    userId,
    buffer,
    extension,
  });

const getCvFileStream = (storageKey) =>
  getFileStreamInRoot(CV_STORAGE_ROOT, storageKey, 'CV file could not be found in storage.');

const getCvFileBuffer = async (storageKey) => {
  const fullPath = resolveSafePathInRoot(CV_STORAGE_ROOT, storageKey);

  try {
    return await fsp.readFile(fullPath);
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new AppError('CV file could not be found in storage.', 404);
    }
    throw error;
  }
};

const deleteCvFile = (storageKey) => deleteFileInRoot(CV_STORAGE_ROOT, storageKey);

// Company Logo Storage helpers
const resolveSafeLogoPath = (storageKey) => resolveSafePathInRoot(LOGO_STORAGE_ROOT, storageKey);

const saveLogoFile = ({ userId, buffer, extension }) =>
  saveFileInRoot({
    rootDir: LOGO_STORAGE_ROOT,
    allowedExtensions: ALLOWED_LOGO_EXTENSIONS,
    userId,
    buffer,
    extension,
  });

const getLogoFileStream = (storageKey) =>
  getFileStreamInRoot(LOGO_STORAGE_ROOT, storageKey, 'Company logo file could not be found in storage.');

const deleteLogoFile = (storageKey) => deleteFileInRoot(LOGO_STORAGE_ROOT, storageKey);

// Micro-Interview Video Storage helpers
const resolveSafeVideoPath = (storageKey) => resolveSafePathInRoot(VIDEO_STORAGE_ROOT, storageKey);

const saveVideoFile = ({ userId, buffer, extension }) =>
  saveFileInRoot({
    rootDir: VIDEO_STORAGE_ROOT,
    allowedExtensions: ALLOWED_VIDEO_EXTENSIONS,
    userId,
    buffer,
    extension,
  });

const saveVideoFromTempFile = async ({ userId, tempPath, extension }) => {
  const safeUserId = String(userId);
  const safeExt = String(extension).toLowerCase();

  if (!SAFE_USER_ID_REGEX.test(safeUserId)) {
    throw new AppError('Invalid user identifier for file storage.', 400);
  }

  if (!ALLOWED_VIDEO_EXTENSIONS.has(safeExt)) {
    throw new AppError('Unsupported file extension.', 400);
  }

  const fileName = `${crypto.randomUUID()}${safeExt}`;
  const storageKey = `${safeUserId}/${fileName}`;
  const fullPath = resolveSafePathInRoot(VIDEO_STORAGE_ROOT, storageKey);

  await fsp.mkdir(path.dirname(fullPath), { recursive: true });
  try {
    await fsp.rename(tempPath, fullPath);
  } catch (error) {
    if (error && error.code === 'EXDEV') {
      await fsp.copyFile(tempPath, fullPath, fs.constants.COPYFILE_EXCL);
      await fsp.unlink(tempPath).catch(() => {});
    } else {
      throw error;
    }
  }

  return {
    storageKey,
    storageProvider: 'local',
  };
};

const getVideoFileStat = async (storageKey) => {
  const fullPath = resolveSafePathInRoot(VIDEO_STORAGE_ROOT, storageKey);

  try {
    const stat = await fsp.stat(fullPath);
    return { fileSize: stat.size };
  } catch {
    throw new AppError('Interview video file could not be found in storage.', 404);
  }
};

const getVideoFileStream = async (storageKey, { start, end } = {}) => {
  const fullPath = resolveSafePathInRoot(VIDEO_STORAGE_ROOT, storageKey);

  let stat;
  try {
    stat = await fsp.stat(fullPath);
  } catch {
    throw new AppError('Interview video file could not be found in storage.', 404);
  }

  const streamOptions = {};
  if (typeof start === 'number') streamOptions.start = start;
  if (typeof end === 'number') streamOptions.end = end;

  return {
    stream: fs.createReadStream(fullPath, streamOptions),
    fileSize: stat.size,
  };
};

const getVideoFileBuffer = async (storageKey) => {
  const fullPath = resolveSafePathInRoot(VIDEO_STORAGE_ROOT, storageKey);

  try {
    return await fsp.readFile(fullPath);
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new AppError('Interview video file could not be found in storage.', 404);
    }
    throw error;
  }
};

const deleteVideoFile = (storageKey) => deleteFileInRoot(VIDEO_STORAGE_ROOT, storageKey);

module.exports = {
  CV_STORAGE_ROOT,
  LOGO_STORAGE_ROOT,
  VIDEO_STORAGE_ROOT,
  resolveSafePath,
  resolveSafeLogoPath,
  resolveSafeVideoPath,
  saveCvFile,
  getCvFileStream,
  getCvFileBuffer,
  deleteCvFile,
  saveLogoFile,
  getLogoFileStream,
  deleteLogoFile,
  saveVideoFile,
  saveVideoFromTempFile,
  getVideoFileStat,
  getVideoFileStream,
  getVideoFileBuffer,
  deleteVideoFile,
};
