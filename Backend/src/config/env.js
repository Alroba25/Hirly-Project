const dotenv = require('dotenv');

dotenv.config();

const parseOrigins = (value, nodeEnv) => {
  if (!value || !String(value).trim()) {
    if (nodeEnv === 'production') {
      console.warn(
        '[Config Warning] CORS_ORIGIN is not set in production. Set CORS_ORIGIN to your Vercel frontend origin(s).'
      );
    }
    return ['http://localhost:3000'];
  }

  const origins = String(value)
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (origins.includes('*')) {
    throw new Error('CORS_ORIGIN cannot contain wildcard "*" when credentials are enabled.');
  }

  for (const origin of origins) {
    let parsed;
    try {
      parsed = new URL(origin);
    } catch {
      throw new Error(`Invalid CORS_ORIGIN entry: "${origin}". Expected full origin like https://example.com.`);
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error(`Invalid CORS_ORIGIN protocol for "${origin}". Use http:// or https://.`);
    }
  }

  return origins;
};

const parseSameSite = (value, nodeEnv) => {
  const defaultSameSite = nodeEnv === 'production' ? 'none' : 'lax';
  const normalized = (value && String(value).trim() ? String(value) : defaultSameSite)
    .trim()
    .toLowerCase();
  const allowed = ['lax', 'strict', 'none'];

  if (!allowed.includes(normalized)) {
    throw new Error(`Invalid COOKIE_SAME_SITE value. Must be one of: ${allowed.join(', ')}.`);
  }

  if (normalized === 'none' && nodeEnv !== 'production') {
    throw new Error('COOKIE_SAME_SITE="none" requires HTTPS (NODE_ENV=production).');
  }

  return normalized;
};

const NODE_ENV = process.env.NODE_ENV || 'development';
const JWT_SECRET = process.env.JWT_SECRET || '';

if (!JWT_SECRET || Buffer.byteLength(JWT_SECRET, 'utf8') < 32) {
  throw new Error(
    'JWT_SECRET must be set and at least 32 bytes long. Generate one with: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"'
  );
}

const CV_MAX_SIZE_MB = Number(process.env.CV_MAX_SIZE_MB) || 5;
const LOGO_MAX_SIZE_MB = Number(process.env.LOGO_MAX_SIZE_MB) || 2;
const VIDEO_MAX_SIZE_MB = Number(process.env.VIDEO_MAX_SIZE_MB) || 50;
const ALLOWED_AI_PROVIDERS = ['gemini', 'openai'];

const parseAiProvider = (value) => {
  if (!value || !String(value).trim()) return '';
  const normalized = String(value).trim().toLowerCase();
  if (!ALLOWED_AI_PROVIDERS.includes(normalized)) {
    throw new Error(`Invalid AI_PROVIDER. Supported providers: ${ALLOWED_AI_PROVIDERS.join(', ')}.`);
  }
  return normalized;
};

const AI_PROVIDER = parseAiProvider(process.env.AI_PROVIDER);
const DEFAULT_AI_MODEL = AI_PROVIDER === 'openai' ? 'gpt-4o-mini' : 'gemini-3.5-flash-lite';
const AI_MODEL = (process.env.AI_MODEL || DEFAULT_AI_MODEL).trim();
const AI_QUESTIONS_MODEL = (process.env.AI_QUESTIONS_MODEL || AI_MODEL).trim();
const AI_SCREENING_MODEL = (process.env.AI_SCREENING_MODEL || AI_MODEL).trim();

const env = Object.freeze({
  NODE_ENV,
  HOST: (process.env.HOST || '0.0.0.0').trim(),
  PORT: Number(process.env.PORT) || 5000,
  MONGO_URI: process.env.MONGO_URI || process.env.MONGODB_URI || '',
  CORS_ORIGINS: Object.freeze(parseOrigins(process.env.CORS_ORIGIN, NODE_ENV)),
  RATE_LIMIT_WINDOW_MS: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  RATE_LIMIT_MAX: Number(process.env.RATE_LIMIT_MAX) || 300,
  AUTH_RATE_LIMIT_WINDOW_MS: Number(process.env.AUTH_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  AUTH_RATE_LIMIT_MAX: Number(process.env.AUTH_RATE_LIMIT_MAX) || 10,
  AI_RATE_LIMIT_WINDOW_MS: Number(process.env.AI_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  AI_RATE_LIMIT_MAX: Number(process.env.AI_RATE_LIMIT_MAX) || 20,
  VIDEO_RATE_LIMIT_WINDOW_MS: Number(process.env.VIDEO_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  VIDEO_RATE_LIMIT_MAX: Number(process.env.VIDEO_RATE_LIMIT_MAX) || 10,
  JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  COOKIE_NAME: process.env.COOKIE_NAME || 'hirely_token',
  COOKIE_SAME_SITE: parseSameSite(process.env.COOKIE_SAME_SITE, NODE_ENV),
  CV_MAX_SIZE_MB,
  CV_MAX_SIZE_BYTES: CV_MAX_SIZE_MB * 1024 * 1024,
  LOGO_MAX_SIZE_MB,
  LOGO_MAX_SIZE_BYTES: LOGO_MAX_SIZE_MB * 1024 * 1024,
  VIDEO_MAX_SIZE_MB,
  VIDEO_MAX_SIZE_BYTES: VIDEO_MAX_SIZE_MB * 1024 * 1024,
  AI_PROVIDER,
  AI_API_KEY: (process.env.AI_API_KEY || '').trim(),
  AI_MODEL,
  AI_QUESTIONS_MODEL,
  AI_SCREENING_MODEL,
  AI_TIMEOUT_MS: Number(process.env.AI_TIMEOUT_MS) || 45000,
  AI_SCREENING_TIMEOUT_MS: Number(process.env.AI_SCREENING_TIMEOUT_MS) || 90000,
  AI_SCREENING_MAX_ATTEMPTS: Number(process.env.AI_SCREENING_MAX_ATTEMPTS) || 3,
  AI_SCREENING_LEASE_MS: Number(process.env.AI_SCREENING_LEASE_MS) || 10 * 60 * 1000,
  AI_SCREENING_POLL_INTERVAL_MS: Number(process.env.AI_SCREENING_POLL_INTERVAL_MS) || 5000,
});

module.exports = env;
