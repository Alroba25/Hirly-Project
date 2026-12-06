const {
  listUserNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} = require('../services/notification.service');

const listNotifications = async (req, res) => {
  const result = await listUserNotifications(req.user._id, req.validatedQuery);

  res.status(200).json({
    status: 'success',
    data: result,
  });
};

const getUnreadCount = async (req, res) => {
  const result = await getUnreadNotificationCount(req.user._id);

  res.status(200).json({
    status: 'success',
    data: result,
  });
};

const markAsRead = async (req, res) => {
  const notification = await markNotificationAsRead(req.user._id, req.params.notificationId);

  res.status(200).json({
    status: 'success',
    message: 'Notification marked as read.',
    data: { notification },
  });
};

const markAllAsRead = async (req, res) => {
  const result = await markAllNotificationsAsRead(req.user._id);

  res.status(200).json({
    status: 'success',
    message: 'All unread notifications marked as read.',
    data: result,
  });
};

module.exports = {
  listNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
};
