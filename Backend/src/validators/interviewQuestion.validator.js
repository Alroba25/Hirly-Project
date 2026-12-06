const AppError = require('../utils/AppError');

const DEFAULT_QUESTION_COUNT = 5;
const MIN_QUESTION_COUNT = 3;
const MAX_QUESTION_COUNT = 10;

const validateGenerateQuestions = (req, res, next) => {
  const body = req.body || {};
  let questionCount = DEFAULT_QUESTION_COUNT;

  if (body.questionCount !== undefined) {
    const parsed = Number(body.questionCount);
    if (!Number.isInteger(parsed) || parsed < MIN_QUESTION_COUNT || parsed > MAX_QUESTION_COUNT) {
      return next(
        new AppError(
          `questionCount must be an integer between ${MIN_QUESTION_COUNT} and ${MAX_QUESTION_COUNT}.`,
          400
        )
      );
    }
    questionCount = parsed;
  }

  req.validatedBody = { questionCount };
  return next();
};

module.exports = {
  validateGenerateQuestions,
  DEFAULT_QUESTION_COUNT,
  MIN_QUESTION_COUNT,
  MAX_QUESTION_COUNT,
};
