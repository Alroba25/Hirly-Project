const { Notification, NOTIFICATION_TYPES } = require('../models/notification.model');
const { CompanyProfile } = require('../models/companyProfile.model');
const AppError = require('../utils/AppError');

const resolveCompanyOwnerUserId = async (companyProfileId) => {
  if (!companyProfileId) return null;
  const company = await CompanyProfile.findById(companyProfileId).select('user').lean();
  return company && company.user ? company.user : null;
};

const createNotification = async ({
  recipient,
  type,
  title,
  message,
  metadata = {},
  dedupeKey,
}) => {
  if (!recipient) return null;

  try {
    const doc = await Notification.create({
      recipient,
      type,
      title,
      message,
      metadata: {
        applicationId: metadata.applicationId || null,
        jobId: metadata.jobId || null,
        interviewId: metadata.interviewId || null,
        screeningId: metadata.screeningId || null,
        status: metadata.status || null,
      },
      isRead: false,
      readAt: null,
      dedupeKey: dedupeKey || undefined,
    });

    return doc.toJSON();
  } catch (error) {
    // Unique sparse index on dedupeKey prevents duplicate notifications safely.
    if (error && error.code === 11000) {
      return null;
    }
    throw error;
  }
};

const notifySafely = async (payload) => {
  try {
    return await createNotification(payload);
  } catch {
    return null;
  }
};

const notifyCompanySafely = async (companyProfileId, payload) => {
  try {
    const recipient = await resolveCompanyOwnerUserId(companyProfileId);
    if (!recipient) return null;
    return await createNotification({ ...payload, recipient });
  } catch {
    return null;
  }
};

const listUserNotifications = async (userId, { isRead, page, limit }) => {
  const filter = { recipient: userId };
  if (typeof isRead === 'boolean') {
    filter.isRead = isRead;
  }

  const skip = (page - 1) * limit;

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter).select('-__v -dedupeKey').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: userId, isRead: false }),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

const getUnreadNotificationCount = async (userId) => {
  const unreadCount = await Notification.countDocuments({
    recipient: userId,
    isRead: false,
  });

  return { unreadCount };
};

const markNotificationAsRead = async (userId, notificationId) => {
  const existing = await Notification.findOne({
    _id: notificationId,
    recipient: userId,
  });

  if (!existing) {
    throw new AppError('Notification not found.', 404);
  }

  if (existing.isRead) {
    return existing.toJSON();
  }

  const updated = await Notification.findOneAndUpdate(
    { _id: notificationId, recipient: userId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } },
    { returnDocument: 'after' }
  );

  if (!updated) {
    const latest = await Notification.findOne({ _id: notificationId, recipient: userId });
    return latest ? latest.toJSON() : existing.toJSON();
  }

  return updated.toJSON();
};

const markAllNotificationsAsRead = async (userId) => {
  const result = await Notification.updateMany(
    { recipient: userId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  return {
    markedCount: result.modifiedCount ?? result.nModified ?? 0,
  };
};

module.exports = {
  NOTIFICATION_TYPES,
  resolveCompanyOwnerUserId,
  createNotification,
  notifySafely,
  notifyCompanySafely,
  listUserNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
};
