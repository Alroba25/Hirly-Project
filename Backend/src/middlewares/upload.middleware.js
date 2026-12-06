const path = require('node:path');
const fsp = require('node:fs/promises');
const crypto = require('node:crypto');
const multer = require('multer');
const env = require('../config/env');
const AppError = require('../utils/AppError');

const VIDEO_TEMP_ROOT = path.resolve(__dirname, '../../uploads/.tmp/interviews');

const ALLOWED_CV_TYPES = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

const ALLOWED_LOGO_TYPES = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

const ALLOWED_VIDEO_TYPES = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
};

const PDF_SIGNATURE = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-
const DOC_SIGNATURE = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]); // OLE2
const ZIP_SIGNATURE = Buffer.from([0x50, 0x4b, 0x03, 0x04]); // PK\x03\x04

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_SIGNATURE = Buffer.from([0xff, 0xd8, 0xff]);
const RIFF_SIGNATURE = Buffer.from([0x52, 0x49, 0x46, 0x46]); // RIFF
const WEBP_SIGNATURE = Buffer.from([0x57, 0x45, 0x42, 0x50]); // WEBP

const WEBM_SIGNATURE = Buffer.from([0x1a, 0x45, 0xdf, 0xa3]); // EBML
const FTYP_BOX = Buffer.from('ftyp', 'ascii');
const QUICKTIME_BOXES = new Set(['ftyp', 'moov', 'mdat', 'wide', 'free']);

const hasPrefix = (buffer, signature) =>
  buffer.length >= signature.length && buffer.subarray(0, signature.length).equals(signature);

const isValidDocxBuffer = (buffer) => {
  if (!hasPrefix(buffer, ZIP_SIGNATURE)) return false;
  // Verify OOXML markers without decompressing the archive (prevents ZIP bomb / XXE exposure).
  return buffer.includes(Buffer.from('[Content_Types].xml')) && buffer.includes(Buffer.from('word/'));
};

const isValidWebpBuffer = (buffer) =>
  buffer.length >= 12 &&
  buffer.subarray(0, 4).equals(RIFF_SIGNATURE) &&
  buffer.subarray(8, 12).equals(WEBP_SIGNATURE);

const matchesCvSignature = (extension, buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return false;
  if (extension === '.pdf') return hasPrefix(buffer, PDF_SIGNATURE);
  if (extension === '.doc') return hasPrefix(buffer, DOC_SIGNATURE);
  if (extension === '.docx') return isValidDocxBuffer(buffer);
  return false;
};

const matchesLogoSignature = (extension, buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return false;
  if (extension === '.png') return hasPrefix(buffer, PNG_SIGNATURE);
  if (extension === '.jpg' || extension === '.jpeg') return hasPrefix(buffer, JPEG_SIGNATURE);
  if (extension === '.webp') return isValidWebpBuffer(buffer);
  return false;
};

const matchesVideoSignature = (extension, buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 8) return false;
  if (extension === '.webm') return hasPrefix(buffer, WEBM_SIGNATURE);
  if (extension === '.mp4') return buffer.subarray(4, 8).equals(FTYP_BOX);
  if (extension === '.mov') return QUICKTIME_BOXES.has(buffer.subarray(4, 8).toString('ascii'));
  return false;
};

const sanitizeOriginalName = (rawName, fallback = 'file') => {
  const base = path.basename(String(rawName || fallback));
  return base.replace(/[\x00-\x1f\x7f<>:"/\\|?*]/g, '_').slice(0, 255) || fallback;
};

const cvUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.CV_MAX_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const expectedMime = ALLOWED_CV_TYPES[ext];

    if (!expectedMime || file.mimetype !== expectedMime) {
      return cb(
        new AppError('Unsupported file format. Only PDF, DOC, and DOCX files are allowed.', 400)
      );
    }

    return cb(null, true);
  },
});

const logoUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.LOGO_MAX_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const expectedMime = ALLOWED_LOGO_TYPES[ext];

    if (!expectedMime || file.mimetype !== expectedMime) {
      return cb(
        new AppError('Unsupported image format. Only PNG, JPEG, and WebP files are allowed.', 400)
      );
    }

    return cb(null, true);
  },
});

const uploadSingleCv = cvUpload.single('cv');
const uploadSingleLogo = logoUpload.single('logo');

const videoDiskStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fsp
      .mkdir(VIDEO_TEMP_ROOT, { recursive: true })
      .then(() => cb(null, VIDEO_TEMP_ROOT))
      .catch((err) => cb(err));
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_VIDEO_TYPES[ext] ? ext : '.tmp';
    cb(null, `${crypto.randomUUID()}${safeExt}`);
  },
});

const videoUpload = multer({
  storage: videoDiskStorage,
  limits: {
    fileSize: env.VIDEO_MAX_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const expectedMime = ALLOWED_VIDEO_TYPES[ext];

    if (!expectedMime || file.mimetype !== expectedMime) {
      return cb(
        new AppError('Unsupported video format. Only MP4, WebM, and MOV files are allowed.', 400)
      );
    }

    return cb(null, true);
  },
});

const uploadSingleVideo = videoUpload.single('video');

const validateCvFileSignature = (req, res, next) => {
  if (!req.file) {
    return next(
      new AppError('CV file is required. Upload a PDF, DOC, or DOCX file using the "cv" field.', 400)
    );
  }

  const extension = path.extname(req.file.originalname || '').toLowerCase();
  const mimeType = ALLOWED_CV_TYPES[extension];

  if (!mimeType || !matchesCvSignature(extension, req.file.buffer)) {
    return next(
      new AppError('Invalid or corrupted CV file. File contents do not match PDF, DOC, or DOCX format.', 400)
    );
  }

  req.validatedCv = {
    originalName: sanitizeOriginalName(req.file.originalname, 'cv'),
    extension,
    mimeType,
    sizeBytes: req.file.size,
    buffer: req.file.buffer,
  };

  return next();
};

const validateLogoFileSignature = (req, res, next) => {
  if (!req.file) {
    return next(
      new AppError('Logo image is required. Upload a PNG, JPEG, or WebP file using the "logo" field.', 400)
    );
  }

  const extension = path.extname(req.file.originalname || '').toLowerCase();
  const mimeType = ALLOWED_LOGO_TYPES[extension];

  if (!mimeType || !matchesLogoSignature(extension, req.file.buffer)) {
    return next(
      new AppError('Invalid or corrupted image file. File contents do not match PNG, JPEG, or WebP format.', 400)
    );
  }

  req.validatedLogo = {
    originalName: sanitizeOriginalName(req.file.originalname, 'logo'),
    extension,
    mimeType,
    sizeBytes: req.file.size,
    buffer: req.file.buffer,
  };

  return next();
};

const readFileHeaderBytes = async (filePath, maxBytes = 16) => {
  const handle = await fsp.open(filePath, 'r');
  try {
    const buffer = Buffer.alloc(maxBytes);
    const { bytesRead } = await handle.read(buffer, 0, maxBytes, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
};

const validateVideoFileSignature = async (req, res, next) => {
  if (!req.file) {
    return next(
      new AppError('Interview video is required. Upload an MP4, WebM, or MOV file using the "video" field.', 400)
    );
  }

  const tempPath = req.file.path || null;
  const cleanupTemp = () => {
    if (tempPath) {
      fsp.unlink(tempPath).catch(() => {});
    }
  };

  // Safety net: ensure temp file is removed if the request aborts before moving to final storage.
  if (tempPath) {
    res.once('close', cleanupTemp);
  }

  try {
    const extension = path.extname(req.file.originalname || '').toLowerCase();
    const mimeType = ALLOWED_VIDEO_TYPES[extension];
    const headerBuffer = tempPath
      ? await readFileHeaderBytes(tempPath, 16)
      : req.file.buffer;

    if (!mimeType || !matchesVideoSignature(extension, headerBuffer)) {
      cleanupTemp();
      return next(
        new AppError('Invalid or corrupted video file. File contents do not match MP4, WebM, or MOV format.', 400)
      );
    }

    req.validatedVideo = {
      originalName: sanitizeOriginalName(req.file.originalname, 'interview_video'),
      extension,
      mimeType,
      sizeBytes: req.file.size,
      tempPath,
      buffer: tempPath ? undefined : req.file.buffer,
    };

    return next();
  } catch (error) {
    cleanupTemp();
    return next(error);
  }
};

module.exports = {
  uploadSingleCv,
  validateCvFileSignature,
  uploadSingleLogo,
  validateLogoFileSignature,
  uploadSingleVideo,
  validateVideoFileSignature,
};
