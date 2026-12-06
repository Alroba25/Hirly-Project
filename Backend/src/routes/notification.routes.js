const express = require('express');
const { authenticate } = require('../middlewares/auth.middleware');
const {
  validateNotificationIdParam,
  validateListNotificationsQuery,
} = require('../validators/notification.validator');
const {
  listNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
} = require('../controllers/notification.controller');

const router = express.Router();

// Accessible to any authenticated user (candidate or company), strictly scoped to req.user._id.
router.use(authenticate);

router.get('/', validateListNotificationsQuery, listNotifications);
router.get('/unread-count', getUnreadCount);
router.patch('/read-all', markAllAsRead);
router.patch('/:notificationId/read', validateNotificationIdParam, markAsRead);

module.exports = router;
