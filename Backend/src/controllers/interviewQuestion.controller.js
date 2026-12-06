const {
  generateQuestionsForApplication,
  getCompanyApplicationQuestions,
  getCandidateApplicationQuestions,
} = require('../services/interviewQuestion.service');

const generateCompanyQuestions = async (req, res) => {
  const { questionSet, alreadyGenerated } = await generateQuestionsForApplication(
    req.user._id,
    req.params.applicationId,
    req.validatedBody
  );

  res.status(alreadyGenerated ? 200 : 201).json({
    status: 'success',
    message: alreadyGenerated
      ? 'Interview questions were already generated for this application.'
      : 'Interview questions generated successfully.',
    data: {
      questionSet,
      alreadyGenerated,
    },
  });
};

const getCompanyQuestions = async (req, res) => {
  const questionSet = await getCompanyApplicationQuestions(
    req.user._id,
    req.params.applicationId
  );

  res.status(200).json({
    status: 'success',
    data: { questionSet },
  });
};

const getCandidateQuestions = async (req, res) => {
  const questionSet = await getCandidateApplicationQuestions(
    req.user._id,
    req.params.applicationId
  );

  res.status(200).json({
    status: 'success',
    data: { questionSet },
  });
};

module.exports = {
  generateCompanyQuestions,
  getCompanyQuestions,
  getCandidateQuestions,
};
