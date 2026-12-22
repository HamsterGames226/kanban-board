const Activity = require('../models/Activity');
const Notification = require('../models/Notification');
const User = require('../models/User');

async function logActivity({ boardId, cardId = null, cardTitle = '', userId, action, details = '' }) {
  try {
    const entry = await Activity.create({
      board: boardId,
      card: cardId,
      cardTitle,
      user: userId,
      action,
      details
    });
    const populated = await Activity.findById(entry._id)
      .populate('user', 'username displayName avatar customAvatar');
    if (global.io) {
      global.io.in(`board:${boardId}`).emit('activity:new', populated);
    }
    return populated;
  } catch (err) {
    console.error('Activity log error:', err.message);
    return null;
  }
}

async function createNotification({ recipientId, actorId, boardId = null, cardId = null, type, message }) {
  try {
    if (!recipientId || recipientId.toString() === actorId?.toString()) return null;
    const notif = await Notification.create({
      recipient: recipientId,
      actor: actorId,
      board: boardId,
      card: cardId,
      type,
      message
    });
    const populated = await Notification.findById(notif._id)
      .populate('actor', 'username displayName avatar customAvatar')
      .populate('board', 'title');
    if (global.io) {
      global.io.in(`user:${recipientId}`).emit('notification:new', populated);
    }
    return populated;
  } catch (err) {
    console.error('Notification create error:', err.message);
    return null;
  }
}

async function notifyMentions({ text, actor, board, card }) {
  if (!text || !board?.members?.length) return [];
  const matches = text.match(/@([a-zA-Z0-9_.-]+)/g);
  if (!matches) return [];
  const usernames = [...new Set(matches.map(m => m.slice(1).toLowerCase()))];
  const memberIds = board.members.map(m => (m.user._id || m.user).toString());
  const users = await User.find({
    _id: { $in: memberIds },
    username: { $in: usernames.map(u => new RegExp(`^${u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')) }
  }).select('_id username');

  const actorName = actor.displayName || actor.username;
  const created = [];
  for (const u of users) {
    if (u._id.toString() === actor._id.toString()) continue;
    const n = await createNotification({
      recipientId: u._id,
      actorId: actor._id,
      boardId: board._id,
      cardId: card._id,
      type: 'mention',
      message: `${actorName} упомянул вас в «${card.title}»`
    });
    if (n) created.push(n);
  }
  return created.map(n => n.recipient.toString());
}

module.exports = { logActivity, createNotification, notifyMentions };
