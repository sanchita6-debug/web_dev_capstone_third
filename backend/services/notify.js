const Notification = require('../models/Notification');
// Fire-and-forget in-app notification.
exports.notify = (user, title, body, link) =>
  Notification.create({ user, title, body, link }).catch((e) => console.error('notify failed', e.message));
