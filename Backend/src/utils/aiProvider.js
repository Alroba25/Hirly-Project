const env = require('../config/env');
const AppError = require('./AppError');

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com';
const VALID_RECOMMENDATIONS = new Set([
  'strong_match',
  'good_match',
  'partial_match',
  'weak_match',
  'insufficient_data',
]);

const ALLOWED_CATEGORIES = new Set([
  'technical',
  'experience',
  'behavioral',
  'problem_solving',
  'role_specific',
]);

const ALLOWED_DIFFICULTIES = new Set(['easy', 'medium', 'hard']);

const buildPrompt = ({ job, candidateSnapshot, cvExcerpt, questionCount }) => {
  const safeJob = {
    title: job.title,
    department: job.department,
    description: job.description || '',
    requirements: job.requirements || [],
    responsibilities: job.responsibilities || [],
    skills: job.skills || [],
    experienceRange: job.experienceRange || '',
  };

  const safeCandidate = {
    primaryJobTitle: candidateSnapshot.primaryJobTitle,
    experienceRange: candidateSnapshot.experienceRange,
    skills: candidateSnapshot.skills || [],
    cvFileName: candidateSnapshot.cv ? candidateSnapshot.cv.originalName : '',
    cvExcerpt: cvExcerpt || '',
  };

  return [
    `You are an expert technical recruiter for Hirely.`,
    `Generate exactly ${questionCount} tailored interview questions specifically customized to BOTH the job position and this candidate's background/CV.`,
    `Avoid generic questions; reference specific skills, requirements, gaps, or experience from the provided context.`,
    `Return ONLY valid JSON matching this exact schema:`,
    `{"questions":[{"questionText":"string (10-1000 chars)","category":"technical|experience|behavioral|problem_solving|role_specific","difficulty":"easy|medium|hard","focusSkill":"string or null","estimatedDurationSeconds":120}]}`,
    `Job Context: ${JSON.stringify(safeJob)}`,
    `Candidate Context: ${JSON.stringify(safeCandidate)}`,
  ].join('\n');
};

const normalizeAndValidateAiQuestions = (parsed, expectedCount) => {
  const list = parsed && Array.isArray(parsed.questions) ? parsed.questions : null;
  if (!list || list.length === 0) {
    throw new AppError('AI provider returned an invalid or empty questions payload.', 502);
  }

  const normalized = [];
  for (let i = 0; i < Math.min(list.length, expectedCount); i += 1) {
    const item = list[i];
    if (!item || typeof item !== 'object') {
      throw new AppError('AI provider returned a malformed question item.', 502);
    }

    const questionText = typeof item.questionText === 'string' ? item.questionText.trim() : '';
    if (questionText.length < 10 || questionText.length > 1000) {
      throw new AppError('AI provider returned a question with invalid text length.', 502);
    }

    const category =
      typeof item.category === 'string' && ALLOWED_CATEGORIES.has(item.category.trim().toLowerCase())
        ? item.category.trim().toLowerCase()
        : 'role_specific';

    const difficulty =
      typeof item.difficulty === 'string' && ALLOWED_DIFFICULTIES.has(item.difficulty.trim().toLowerCase())
        ? item.difficulty.trim().toLowerCase()
        : 'medium';

    const focusSkill =
      typeof item.focusSkill === 'string' && item.focusSkill.trim()
        ? item.focusSkill.trim().slice(0, 80)
        : null;

    const rawDuration = Number(item.estimatedDurationSeconds);
    const estimatedDurationSeconds =
      Number.isFinite(rawDuration) && rawDuration >= 30 && rawDuration <= 600
        ? Math.round(rawDuration)
        : 120;

    normalized.push({
      order: i + 1,
      questionText,
      category,
      difficulty,
      focusSkill,
      estimatedDurationSeconds,
    });
  }

  return normalized;
};

const VALID_THINKING_LEVELS = new Set(['LOW', 'MEDIUM', 'HIGH']);
const GEMINI_25_THINKING_BUDGETS = Object.freeze({
  LOW: 1024,
  MEDIUM: 4096,
  HIGH: 8192,
});

const buildGeminiGenerationConfig = ({ model = env.AI_MODEL, thinkingLevel = 'LOW' } = {}) => {
  const normalizedLevel = String(thinkingLevel || 'LOW').toUpperCase();
  if (!VALID_THINKING_LEVELS.has(normalizedLevel)) {
    throw new AppError(`Unsupported Gemini thinkingLevel: ${thinkingLevel}`, 500);
  }

  // Gemini 2.5 models use numeric thinkingBudget; Gemini 3.x models use thinkingLevel.
  const isGemini25 = /^gemini-2\.5/i.test(String(model || ''));
  const thinkingConfig = isGemini25
    ? { thinkingBudget: GEMINI_25_THINKING_BUDGETS[normalizedLevel] }
    : { thinkingLevel: normalizedLevel };

  return {
    responseMimeType: 'application/json',
    thinkingConfig,
  };
};

const extractGeminiJsonText = (data) => {
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts) || parts.length === 0) {
    throw new AppError('AI provider returned an empty response.', 502);
  }

  // Skip thinking parts ({ thought: true }) produced by Gemini 3.x models.
  const answerTexts = parts
    .filter((part) => part && !part.thought && typeof part.text === 'string' && part.text.trim())
    .map((part) => part.text.trim());

  if (answerTexts.length === 0) {
    throw new AppError('AI provider returned no final answer text.', 502);
  }

  const rawText = answerTexts.join('\n').trim();
  const unwrapped = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(unwrapped);
  } catch {
    throw new AppError('AI provider returned invalid JSON output.', 502);
  }
};

const classifyGeminiHttpError = (status) => {
  if (status === 401) return 'authentication';
  if (status === 403) return 'permission';
  if (status === 429) return 'quota';
  if (status === 404) return 'not_found';
  if (status === 400) return 'invalid_request';
  if (typeof status === 'number' && status >= 500) return 'server';
  return 'unknown';
};

const extractSafeGeminiErrorDetails = async (response) => {
  if (!response) return { geminiCode: null, geminiStatus: null, geminiMessage: null };

  let rawText = '';
  try {
    if (typeof response.text === 'function') {
      rawText = await response.text();
    } else if (typeof response.json === 'function') {
      rawText = JSON.stringify(await response.json());
    }
  } catch {
    return { geminiCode: null, geminiStatus: null, geminiMessage: null };
  }

  if (!rawText) return { geminiCode: null, geminiStatus: null, geminiMessage: null };

  try {
    const parsed = JSON.parse(rawText);
    const errObj = parsed && parsed.error && typeof parsed.error === 'object' ? parsed.error : null;
    if (errObj) {
      return {
        geminiCode: errObj.code ?? null,
        geminiStatus: typeof errObj.status === 'string' ? errObj.status : null,
        geminiMessage:
          typeof errObj.message === 'string' ? errObj.message.slice(0, 300) : null,
      };
    }
  } catch {
    // Non-JSON upstream error body; keep bounded plain snippet without headers/keys.
  }

  return {
    geminiCode: null,
    geminiStatus: null,
    geminiMessage: rawText.trim().slice(0, 200) || null,
  };
};

const mapGeminiHttpError = async (
  response,
  fallbackMessage,
  { operation = 'gemini_request', model = null } = {}
) => {
  const status = response && response.status;
  const errorCategory = classifyGeminiHttpError(status);
  const details = await extractSafeGeminiErrorDetails(response);

  // Safe server-side diagnostic log (never logs API keys, headers, prompts, or CV/video content).
  console.error('[AI Provider Error]', {
    provider: 'gemini',
    operation,
    model,
    upstreamHttpStatus: status ?? null,
    errorCategory,
    geminiCode: details.geminiCode,
    geminiStatus: details.geminiStatus,
    geminiMessage: details.geminiMessage,
  });

  if (status === 503) {
    return new AppError(
      'AI model is currently experiencing high demand. Please try again shortly.',
      503
    );
  }
  if (status === 429) {
    return new AppError(
      'AI provider rate limit exceeded. Please try again later.',
      429
    );
  }
  if (status === 400) {
    return new AppError('AI provider rejected the request payload.', 400);
  }
  if (status === 401 || status === 403) {
    return new AppError(
      'AI provider authentication failed. Check server AI configuration.',
      502
    );
  }

  return new AppError(fallbackMessage, 502);
};

const callGeminiProvider = async ({ prompt, apiKey, model, timeoutMs }) => {
  const url = `${GEMINI_BASE_URL}/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: buildGeminiGenerationConfig({
        model,
        thinkingLevel: 'LOW',
      }),
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    throw await mapGeminiHttpError(
      response,
      'AI provider failed to generate interview questions.',
      { operation: 'generate_questions', model }
    );
  }

  const data = await response.json();
  return extractGeminiJsonText(data);
};

const callOpenAiProvider = async ({ prompt, apiKey, model, timeoutMs }) => {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'You output strictly valid JSON only.' },
        { role: 'user', content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    throw new AppError('AI provider failed to generate interview questions.', 502);
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) {
    throw new AppError('AI provider returned an empty response.', 502);
  }

  return JSON.parse(text);
};

const generateQuestionsWithAi = async ({ job, candidateSnapshot, cvExcerpt, questionCount }) => {
  if (!env.AI_PROVIDER || !env.AI_API_KEY) {
    throw new AppError(
      'AI question generation is not configured. Set AI_PROVIDER (gemini or openai) and AI_API_KEY in environment variables.',
      503
    );
  }

  const prompt = buildPrompt({ job, candidateSnapshot, cvExcerpt, questionCount });

  const questionsModel = env.AI_QUESTIONS_MODEL;
  let rawParsed;
  try {
    if (env.AI_PROVIDER === 'gemini') {
      rawParsed = await callGeminiProvider({
        prompt,
        apiKey: env.AI_API_KEY,
        model: questionsModel,
        timeoutMs: env.AI_TIMEOUT_MS,
      });
    } else if (env.AI_PROVIDER === 'openai') {
      rawParsed = await callOpenAiProvider({
        prompt,
        apiKey: env.AI_API_KEY,
        model: questionsModel,
        timeoutMs: env.AI_TIMEOUT_MS,
      });
    } else {
      throw new AppError('Unsupported AI provider configuration.', 503);
    }
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
      console.error('[AI Provider Error]', {
        provider: env.AI_PROVIDER,
        operation: 'generate_questions',
        model: questionsModel,
        upstreamHttpStatus: null,
        errorCategory: 'timeout',
        errorName: error.name,
      });
      throw new AppError('AI provider request timed out. Please try again.', 504);
    }
    console.error('[AI Provider Error]', {
      provider: env.AI_PROVIDER,
      operation: 'generate_questions',
      model: questionsModel,
      upstreamHttpStatus: null,
      errorCategory: 'network',
      errorName: error && error.name ? error.name : 'Error',
      errorCode: error && error.cause && error.cause.code ? error.cause.code : null,
    });
    throw new AppError('AI provider request failed.', 502);
  }

  const questions = normalizeAndValidateAiQuestions(rawParsed, questionCount);

  return {
    provider: env.AI_PROVIDER,
    model: questionsModel,
    questions,
  };
};

const normalizeForQuoteMatch = (text) =>
  String(text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const clampScore = (val) => {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
};

const normalizeStringList = (arr, maxItems = 15, maxLen = 200) => {
  if (!Array.isArray(arr)) return [];
  const seen = new Set();
  const out = [];
  for (const item of arr) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, maxLen);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(trimmed);
      if (out.length >= maxItems) break;
    }
  }
  return out;
};

const assertGeminiScreeningConfigured = () => {
  if (env.AI_PROVIDER !== 'gemini' || !env.AI_API_KEY) {
    throw new AppError(
      'AI screening is not configured. Set AI_PROVIDER="gemini" and AI_API_KEY in environment variables.',
      503
    );
  }
};

const uploadFileToGemini = async ({ buffer, mimeType, displayName, apiKey, timeoutMs }) => {
  const startRes = await fetch(`${GEMINI_BASE_URL}/upload/v1beta/files`, {
    method: 'POST',
    headers: {
      'x-goog-api-key': apiKey,
      'X-Goog-Upload-Protocol': 'resumable',
      'X-Goog-Upload-Command': 'start',
      'X-Goog-Upload-Header-Content-Length': String(buffer.length),
      'X-Goog-Upload-Header-Content-Type': mimeType,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ file: { display_name: displayName || 'interview_video' } }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!startRes.ok) {
    throw await mapGeminiHttpError(
      startRes,
      'Failed to initialize video upload to Gemini Files API.',
      { operation: 'files_upload_start' }
    );
  }

  const uploadUrl = startRes.headers.get('x-goog-upload-url');
  if (!uploadUrl) {
    throw new AppError('Gemini Files API did not return an upload URL.', 502);
  }

  const uploadRes = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      'Content-Length': String(buffer.length),
      'X-Goog-Upload-Offset': '0',
      'X-Goog-Upload-Command': 'upload, finalize',
    },
    body: buffer,
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!uploadRes.ok) {
    throw await mapGeminiHttpError(
      uploadRes,
      'Failed to upload video bytes to Gemini Files API.',
      { operation: 'files_upload_bytes' }
    );
  }

  const uploadedData = await uploadRes.json();
  const fileInfo = uploadedData.file || uploadedData;
  const fileName = fileInfo && fileInfo.name;
  let fileUri = fileInfo && fileInfo.uri;
  let state = fileInfo && fileInfo.state;

  if (!fileName || !fileUri) {
    throw new AppError('Gemini Files API returned incomplete file metadata.', 502);
  }

  // Poll until file state is ACTIVE (videos undergo async processing on Gemini).
  const deadline = Date.now() + timeoutMs;
  while (state === 'PROCESSING') {
    if (Date.now() >= deadline) {
      throw new AppError('Timed out waiting for Gemini video processing.', 504);
    }
    await new Promise((r) => setTimeout(r, 2000));
    const pollRes = await fetch(`${GEMINI_BASE_URL}/v1beta/${fileName}`, {
      method: 'GET',
      headers: { 'x-goog-api-key': apiKey },
      signal: AbortSignal.timeout(Math.min(15000, timeoutMs)),
    });
    if (!pollRes.ok) {
      throw await mapGeminiHttpError(
        pollRes,
        'Failed to poll Gemini file processing state.',
        { operation: 'files_poll_state' }
      );
    }
    const polled = await pollRes.json();
    const polledFile = polled.file || polled;
    state = polledFile.state;
    fileUri = polledFile.uri || fileUri;
  }

  if (state && state !== 'ACTIVE') {
    throw new AppError('Gemini failed to process the uploaded video file.', 502);
  }

  return { fileName, fileUri, mimeType };
};

const deleteFileFromGemini = async ({ fileName, apiKey, timeoutMs = 15000 }) => {
  if (!fileName || !apiKey) return;
  try {
    await fetch(`${GEMINI_BASE_URL}/v1beta/${fileName}`, {
      method: 'DELETE',
      headers: { 'x-goog-api-key': apiKey },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    // Best-effort remote cleanup; Gemini also auto-deletes files after 48h.
  }
};

const transcribeAndAlignWithGemini = async ({
  fileUri,
  mimeType,
  questionsSnapshot,
  apiKey,
  model,
  timeoutMs,
}) => {
  const prompt = [
    'Transcribe the candidate speech from this interview video verbatim without inventing or embellishing any words.',
    'Then align each spoken answer to the ordered interview questions below.',
    'If a question was not answered or no speech is audible for it, set "answered": false and "answerTranscript": "".',
    'Return ONLY valid JSON matching:',
    '{"fullTranscript":"string","answers":[{"order":1,"answered":true,"answerTranscript":"string","startSeconds":0,"endSeconds":45}]}',
    `Ordered Questions: ${JSON.stringify(
      questionsSnapshot.map((q) => ({ order: q.order, questionText: q.questionText }))
    )}`,
  ].join('\n');

  const url = `${GEMINI_BASE_URL}/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { fileData: { mimeType, fileUri } },
            { text: prompt },
          ],
        },
      ],
      generationConfig: buildGeminiGenerationConfig({
        model,
        thinkingLevel: 'LOW',
      }),
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    throw await mapGeminiHttpError(
      response,
      'Gemini failed to transcribe the interview video.',
      { operation: 'transcribe_interview', model }
    );
  }

  const data = await response.json();
  return extractGeminiJsonText(data);
};

const evaluateTranscriptWithGemini = async ({
  fullTranscript,
  alignedAnswers,
  questionsSnapshot,
  job,
  candidateSnapshot,
  cvExcerpt,
  apiKey,
  model,
  timeoutMs,
}) => {
  const prompt = [
    'You are an objective technical recruitment evaluator for Hirely.',
    'Evaluate ONLY what the candidate actually said in the provided transcript against the job requirements and candidate CV.',
    'STRICT ANTI-HALLUCINATION RULES:',
    '1. Never invent answers, experience, or skills not explicitly supported by the transcript or CV.',
    '2. For every answered question, include at least one verbatim quote from answerTranscript in "evidenceQuotes".',
    '3. If a question is unanswered (answered=false or empty answerTranscript), set all scores to 0 and evidenceQuotes to [].',
    'Return ONLY valid JSON matching:',
    '{"questionEvaluations":[{"order":1,"relevanceScore":0,"completenessScore":0,"clarityScore":0,"overallQuestionScore":0,"demonstratedSkills":[],"strengths":[],"weaknesses":[],"evidenceQuotes":[],"feedback":"string"}],"summary":{"overallScore":0,"jobFitScore":0,"recommendation":"strong_match|good_match|partial_match|weak_match|insufficient_data","demonstratedSkills":[],"missingOrWeakSkills":[],"strengths":[],"weaknesses":[],"jobAlignmentSummary":"string","overallExplanation":"string"}}',
    `Job: ${JSON.stringify({
      title: job.title,
      department: job.department,
      description: job.description || '',
      requirements: job.requirements || [],
      skills: job.skills || [],
      experienceRange: job.experienceRange || '',
    })}`,
    `Candidate Profile & CV Context: ${JSON.stringify({
      primaryJobTitle: candidateSnapshot.primaryJobTitle,
      experienceRange: candidateSnapshot.experienceRange,
      skills: candidateSnapshot.skills || [],
      cvExcerpt: cvExcerpt || '',
    })}`,
    `Questions: ${JSON.stringify(
      questionsSnapshot.map((q) => ({
        order: q.order,
        questionText: q.questionText,
        focusSkill: q.focusSkill || null,
      }))
    )}`,
    `Full Transcript: ${JSON.stringify(fullTranscript)}`,
    `Aligned Answers: ${JSON.stringify(alignedAnswers)}`,
  ].join('\n');

  const url = `${GEMINI_BASE_URL}/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: buildGeminiGenerationConfig({
        model,
        thinkingLevel: 'MEDIUM',
      }),
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    throw await mapGeminiHttpError(
      response,
      'Gemini failed to evaluate the interview transcript.',
      { operation: 'evaluate_interview', model }
    );
  }

  const data = await response.json();
  return extractGeminiJsonText(data);
};

const validateAndNormalizeScreeningOutput = ({
  fullTranscript,
  alignedAnswers,
  rawEvaluation,
  questionsSnapshot,
}) => {
  const safeTranscript = typeof fullTranscript === 'string' ? fullTranscript.trim() : '';
  const normalizedFull = normalizeForQuoteMatch(safeTranscript);

  const answersByOrder = new Map();
  if (Array.isArray(alignedAnswers)) {
    for (const item of alignedAnswers) {
      if (item && Number.isInteger(Number(item.order))) {
        answersByOrder.set(Number(item.order), item);
      }
    }
  }

  const evalsByOrder = new Map();
  if (rawEvaluation && Array.isArray(rawEvaluation.questionEvaluations)) {
    for (const item of rawEvaluation.questionEvaluations) {
      if (item && Number.isInteger(Number(item.order))) {
        evalsByOrder.set(Number(item.order), item);
      }
    }
  }

  const questionEvaluations = questionsSnapshot.map((q) => {
    const ans = answersByOrder.get(q.order) || {};
    const ev = evalsByOrder.get(q.order) || {};

    const answerTranscript =
      typeof ans.answerTranscript === 'string' ? ans.answerTranscript.trim() : '';
    const answered = Boolean(ans.answered) && answerTranscript.length > 0;
    const startSeconds =
      Number.isFinite(Number(ans.startSeconds)) && Number(ans.startSeconds) >= 0
        ? Number(ans.startSeconds)
        : null;
    const endSeconds =
      Number.isFinite(Number(ans.endSeconds)) && Number(ans.endSeconds) >= 0
        ? Number(ans.endSeconds)
        : null;

    if (!answered) {
      return {
        questionId: q.questionId || null,
        order: q.order,
        questionText: q.questionText,
        focusSkill: q.focusSkill || null,
        answered: false,
        answerTranscript: '',
        startSeconds,
        endSeconds,
        relevanceScore: 0,
        completenessScore: 0,
        clarityScore: 0,
        overallQuestionScore: 0,
        demonstratedSkills: [],
        strengths: [],
        weaknesses: ['Question was not answered in the submitted video.'],
        evidenceQuotes: [],
        feedback: 'No answer was detected for this question.',
      };
    }

    const normalizedAnswer = normalizeForQuoteMatch(answerTranscript);
    const rawQuotes = normalizeStringList(ev.evidenceQuotes, 5, 300);
    // Keep only quotes genuinely grounded in the candidate's transcript.
    const groundedQuotes = rawQuotes.filter((quote) => {
      const nq = normalizeForQuoteMatch(quote);
      return nq.length >= 4 && (normalizedAnswer.includes(nq) || normalizedFull.includes(nq));
    });

    if (groundedQuotes.length === 0) {
      throw new AppError(
        `AI evaluation for question ${q.order} failed evidence-quote grounding validation.`,
        502
      );
    }

    return {
      questionId: q.questionId || null,
      order: q.order,
      questionText: q.questionText,
      focusSkill: q.focusSkill || null,
      answered: true,
      answerTranscript,
      startSeconds,
      endSeconds,
      relevanceScore: clampScore(ev.relevanceScore),
      completenessScore: clampScore(ev.completenessScore),
      clarityScore: clampScore(ev.clarityScore),
      overallQuestionScore: clampScore(ev.overallQuestionScore),
      demonstratedSkills: normalizeStringList(ev.demonstratedSkills, 10, 60),
      strengths: normalizeStringList(ev.strengths, 5, 200),
      weaknesses: normalizeStringList(ev.weaknesses, 5, 200),
      evidenceQuotes: groundedQuotes,
      feedback: typeof ev.feedback === 'string' ? ev.feedback.trim().slice(0, 1000) : '',
    };
  });

  const rawSummary = rawEvaluation && rawEvaluation.summary;
  if (!rawSummary || typeof rawSummary !== 'object') {
    throw new AppError('AI evaluation response is missing the summary object.', 502);
  }

  const jobAlignmentSummary =
    typeof rawSummary.jobAlignmentSummary === 'string'
      ? rawSummary.jobAlignmentSummary.trim().slice(0, 2000)
      : '';
  const overallExplanation =
    typeof rawSummary.overallExplanation === 'string'
      ? rawSummary.overallExplanation.trim().slice(0, 2000)
      : '';

  if (!jobAlignmentSummary || !overallExplanation) {
    throw new AppError('AI evaluation summary is missing required explanations.', 502);
  }

  const recommendation =
    typeof rawSummary.recommendation === 'string' &&
    VALID_RECOMMENDATIONS.has(rawSummary.recommendation.trim().toLowerCase())
      ? rawSummary.recommendation.trim().toLowerCase()
      : 'insufficient_data';

  return {
    fullTranscript: safeTranscript,
    questionEvaluations,
    summary: {
      overallScore: clampScore(rawSummary.overallScore),
      jobFitScore: clampScore(rawSummary.jobFitScore),
      recommendation,
      demonstratedSkills: normalizeStringList(rawSummary.demonstratedSkills, 20, 60),
      missingOrWeakSkills: normalizeStringList(rawSummary.missingOrWeakSkills, 20, 60),
      strengths: normalizeStringList(rawSummary.strengths, 10, 250),
      weaknesses: normalizeStringList(rawSummary.weaknesses, 10, 250),
      jobAlignmentSummary,
      overallExplanation,
    },
  };
};

const screenInterviewWithGemini = async ({
  videoBuffer,
  videoMimeType,
  videoOriginalName,
  questionsSnapshot,
  job,
  candidateSnapshot,
  cvExcerpt,
}) => {
  assertGeminiScreeningConfigured();

  const apiKey = env.AI_API_KEY;
  const model = env.AI_SCREENING_MODEL;
  const timeoutMs = env.AI_SCREENING_TIMEOUT_MS;

  let uploadedFileName = null;
  try {
    const uploaded = await module.exports.uploadFileToGemini({
      buffer: videoBuffer,
      mimeType: videoMimeType,
      displayName: videoOriginalName,
      apiKey,
      timeoutMs,
    });
    uploadedFileName = uploaded.fileName;

    const transcription = await module.exports.transcribeAndAlignWithGemini({
      fileUri: uploaded.fileUri,
      mimeType: uploaded.mimeType,
      questionsSnapshot,
      apiKey,
      model,
      timeoutMs,
    });

    const rawEvaluation = await module.exports.evaluateTranscriptWithGemini({
      fullTranscript: transcription.fullTranscript,
      alignedAnswers: transcription.answers,
      questionsSnapshot,
      job,
      candidateSnapshot,
      cvExcerpt,
      apiKey,
      model,
      timeoutMs,
    });

    const validated = validateAndNormalizeScreeningOutput({
      fullTranscript: transcription.fullTranscript,
      alignedAnswers: transcription.answers,
      rawEvaluation,
      questionsSnapshot,
    });

    return {
      provider: 'gemini',
      transcriptionModel: model,
      evaluationModel: model,
      ...validated,
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
      console.error('[AI Provider Error]', {
        provider: 'gemini',
        operation: 'screen_interview',
        model,
        upstreamHttpStatus: null,
        errorCategory: 'timeout',
        errorName: error.name,
      });
      throw new AppError('AI screening request timed out. Please try again.', 504);
    }
    console.error('[AI Provider Error]', {
      provider: 'gemini',
      operation: 'screen_interview',
      model,
      upstreamHttpStatus: null,
      errorCategory: 'network',
      errorName: error && error.name ? error.name : 'Error',
      errorCode: error && error.cause && error.cause.code ? error.cause.code : null,
    });
    throw new AppError('AI screening provider request failed.', 502);
  } finally {
    // Always delete the temporary remote video copy from Gemini Files API.
    if (uploadedFileName) {
      await module.exports.deleteFileFromGemini({ fileName: uploadedFileName, apiKey });
    }
  }
};

module.exports = {
  buildPrompt,
  buildGeminiGenerationConfig,
  extractGeminiJsonText,
  classifyGeminiHttpError,
  mapGeminiHttpError,
  normalizeAndValidateAiQuestions,
  generateQuestionsWithAi,
  assertGeminiScreeningConfigured,
  uploadFileToGemini,
  deleteFileFromGemini,
  transcribeAndAlignWithGemini,
  evaluateTranscriptWithGemini,
  validateAndNormalizeScreeningOutput,
  screenInterviewWithGemini,
};
