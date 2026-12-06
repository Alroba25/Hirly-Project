const {
  startMicroInterview,
  getCandidateMicroInterview,
  submitMicroInterviewVideo,
  getCandidateInterviewVideo,
  getCompanyMicroInterview,
  getCompanyInterviewVideo,
} = require('../services/microInterview.service');

const pipeVideoResponse = (res, next, videoPayload) => {
  const { stream, originalName, mimeType, fileSize, start, end, isPartial } = videoPayload;
  const safeFilename = encodeURIComponent(originalName);

  res.setHeader('Content-Type', mimeType);
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${safeFilename}`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Cache-Control', 'private, no-store');

  if (isPartial) {
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
    res.setHeader('Content-Length', end - start + 1);
  } else {
    res.status(200);
    res.setHeader('Content-Length', fileSize);
  }

  res.on('close', () => {
    if (!stream.destroyed) stream.destroy();
  });
  stream.on('error', (err) => next(err));
  stream.pipe(res);
};

const startCandidateInterview = async (req, res) => {
  const { session, alreadyStarted } = await startMicroInterview(
    req.user._id,
    req.params.applicationId
  );

  res.status(alreadyStarted ? 200 : 201).json({
    status: 'success',
    message: alreadyStarted
      ? 'Micro-interview session is already active.'
      : 'Micro-interview session started successfully.',
    data: {
      session,
      alreadyStarted,
    },
  });
};

const getCandidateInterview = async (req, res) => {
  const session = await getCandidateMicroInterview(req.user._id, req.params.applicationId);

  res.status(200).json({
    status: 'success',
    data: { session },
  });
};

const uploadCandidateInterviewVideo = async (req, res) => {
  const session = await submitMicroInterviewVideo(
    req.user._id,
    req.params.applicationId,
    req.validatedVideo
  );

  res.status(200).json({
    status: 'success',
    message: 'Micro-interview video submitted successfully.',
    data: { session },
  });
};

const streamCandidateInterviewVideo = async (req, res, next) => {
  const payload = await getCandidateInterviewVideo(
    req.user._id,
    req.params.applicationId,
    req.headers.range
  );
  pipeVideoResponse(res, next, payload);
};

const getCompanyInterview = async (req, res) => {
  const session = await getCompanyMicroInterview(req.user._id, req.params.applicationId);

  res.status(200).json({
    status: 'success',
    data: { session },
  });
};

const streamCompanyInterviewVideo = async (req, res, next) => {
  const payload = await getCompanyInterviewVideo(
    req.user._id,
    req.params.applicationId,
    req.headers.range
  );
  pipeVideoResponse(res, next, payload);
};

module.exports = {
  startCandidateInterview,
  getCandidateInterview,
  uploadCandidateInterviewVideo,
  streamCandidateInterviewVideo,
  getCompanyInterview,
  streamCompanyInterviewVideo,
};
