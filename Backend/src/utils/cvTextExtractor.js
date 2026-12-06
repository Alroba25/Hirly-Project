const path = require('node:path');
const { PDFParse } = require('pdf-parse');
const mammoth = require('mammoth');
const WordExtractor = require('word-extractor');
const { getCvFileBuffer } = require('./fileStorage');
const AppError = require('./AppError');

const MAX_EXTRACTED_CHARS = 8000;

const MIME_PDF = 'application/pdf';
const MIME_DOC = 'application/msword';
const MIME_DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

const normalizeExtractedText = (rawText) => {
  if (typeof rawText !== 'string') return '';

  return rawText
    .replace(/\0/g, '')
    .replace(/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, MAX_EXTRACTED_CHARS);
};

const extractPdfText = async (buffer) => {
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  try {
    const result = await parser.getText();
    if (result && Array.isArray(result.pages)) {
      return result.pages.map((page) => (typeof page.text === 'string' ? page.text : '')).join('\n');
    }
    return result && typeof result.text === 'string' ? result.text : '';
  } finally {
    await parser.destroy().catch(() => {});
  }
};

const extractDocxText = async (buffer) => {
  const result = await mammoth.extractRawText({ buffer });
  return result && typeof result.value === 'string' ? result.value : '';
};

const extractDocText = async (buffer) => {
  const extractor = new WordExtractor();
  const doc = await extractor.extract(buffer);
  return doc && typeof doc.getBody === 'function' ? doc.getBody() : '';
};

const resolveFormat = (mimeType, storageKey) => {
  if (mimeType === MIME_PDF) return 'pdf';
  if (mimeType === MIME_DOCX) return 'docx';
  if (mimeType === MIME_DOC) return 'doc';

  const ext = path.extname(String(storageKey || '')).toLowerCase();
  if (ext === '.pdf') return 'pdf';
  if (ext === '.docx') return 'docx';
  if (ext === '.doc') return 'doc';

  return null;
};

const extractTextFromBuffer = async (buffer, { mimeType, storageKey } = {}) => {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new AppError('The CV file is empty and cannot be processed.', 422);
  }

  const format = resolveFormat(mimeType, storageKey);
  if (!format) {
    throw new AppError('Unsupported CV format for text extraction.', 400);
  }

  let rawText;
  try {
    if (format === 'pdf') {
      rawText = await extractPdfText(buffer);
    } else if (format === 'docx') {
      rawText = await extractDocxText(buffer);
    } else {
      rawText = await extractDocText(buffer);
    }
  } catch (error) {
    if (error instanceof AppError) throw error;
    // Never log CV contents or raw parser dumps that may include candidate PII.
    throw new AppError(
      'Failed to extract readable text from the CV file. The file may be corrupted or password-protected.',
      422
    );
  }

  const normalized = normalizeExtractedText(rawText);
  if (!normalized) {
    throw new AppError(
      'The CV file contains no extractable text (for example, an empty or scanned image-only document).',
      422
    );
  }

  return normalized;
};

const readSnapshotCvExcerpt = async (cvSnapshot) => {
  if (!cvSnapshot || !cvSnapshot.storageKey) {
    throw new AppError('No CV snapshot is attached to this application.', 400);
  }

  // Always read strictly from the immutable application snapshot CV via fileStorage.
  const buffer = await getCvFileBuffer(cvSnapshot.storageKey);
  return extractTextFromBuffer(buffer, {
    mimeType: cvSnapshot.mimeType,
    storageKey: cvSnapshot.storageKey,
  });
};

module.exports = {
  MAX_EXTRACTED_CHARS,
  normalizeExtractedText,
  extractTextFromBuffer,
  readSnapshotCvExcerpt,
};
