const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const Card = require('../models/Card');
const Column = require('../models/Column');
const Board = require('../models/Board');
const auth = require('../middleware/auth');
const { logActivity, createNotification, notifyMentions } = require('../utils/activity');
const router = express.Router();

// Configure Cloudinary if env vars are present
if (process.env.CLOUDINARY_NAME) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
}

let attachmentStorage;
if (process.env.CLOUDINARY_NAME) {
  attachmentStorage = new CloudinaryStorage({
    cloudinary,
    params: async (req, file) => ({
      folder: 'taskboard-attachments',
      resource_type: file.mimetype.startsWith('image/') ? 'image' : 'raw',
      public_id: `att-${Date.now()}-${Math.round(Math.random() * 1e9)}`
    })
  });
} else {
  const attachmentsDir = path.join(__dirname, '../uploads/attachments');
  if (!fs.existsSync(attachmentsDir)) {
    fs.mkdirSync(attachmentsDir, { recursive: true });
  }
  attachmentStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, attachmentsDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || '');
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      cb(null, 'att-' + uniqueSuffix + ext);
    }
  });
}

const uploadAttachment = multer({
  storage: attachmentStorage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

const populateCard = (query) =>
  query
    .populate('assignees', 'username avatar customAvatar displayName')
    .populate('createdBy', 'username avatar customAvatar displayName')
    .populate('comments.user', 'username avatar customAvatar displayName')
    .populate('attachments.uploadedBy', 'username avatar customAvatar displayName');

// Helper: проверка роли
async function checkRole(userId, boardId, minRole = 'member') {
  const board = await Board.findById(boardId);
  if (!board) return { allowed: false, message: 'Доска не найдена' };

  const member = board.members.find(m => m.user.toString() === userId.toString());
  if (!member) return { allowed: false, message: 'Нет доступа' };

  const roles = ['viewer', 'member', 'admin', 'owner'];
  const userLevel = roles.indexOf(member.role);
  const requiredLevel = roles.indexOf(minRole);

  if (userLevel < requiredLevel) {
    return { allowed: false, message: 'Недостаточно прав' };
  }

  return { allowed: true, role: member.role, board };
}

// Create card (member+)
router.post('/', auth, async (req, res) => {
  try {
    const { title, description, columnId, boardId, priority, checklist, labels, coverImage, dueDate } = req.body;

    const roleCheck = await checkRole(req.user._id, boardId, 'member');
    if (!roleCheck.allowed) return res.status(403).json({ message: roleCheck.message });

    const column = await Column.findById(columnId);
    if (!column) return res.status(404).json({ message: 'Столбец не найден' });

    const cardCount = await Card.countDocuments({ column: columnId });

    const card = new Card({
      title,
      description: description || '',
      column: columnId,
      board: boardId,
      priority: priority || 'none',
      checklist: Array.isArray(checklist) ? checklist : [],
      labels: Array.isArray(labels) ? labels : [],
      coverImage: coverImage || '',
      dueDate: dueDate || null,
      order: cardCount,
      createdBy: req.user._id
    });

    await card.save();
    column.cards.push(card._id);
    await column.save();

    await logActivity({
      boardId,
      cardId: card._id,
      cardTitle: card.title,
      userId: req.user._id,
      action: 'card_created',
      details: column.title
    });

    const populatedCard = await populateCard(Card.findById(card._id));

    global.io.in(`board:${boardId}`).emit('board:refresh', { boardId });
    res.status(201).json(populatedCard);
  } catch (error) {
    console.error('Card create error:', error);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// Update card (member+)
router.put('/:id', auth, async (req, res) => {
  try {
    const card = await Card.findById(req.params.id);
    if (!card) return res.status(404).json({ message: 'Карточка не найдена' });

    const roleCheck = await checkRole(req.user._id, card.board, 'member');
    if (!roleCheck.allowed) return res.status(403).json({ message: roleCheck.message });

    const prevAssignees = (card.assignees || []).map(a => a.toString());
    const allowedFields = ['title', 'description', 'priority', 'labels', 'assignees', 'dueDate', 'order', 'checklist', 'coverImage'];
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) card[field] = req.body[field];
    });

    await card.save();

    // Notify newly assigned users
    if (Array.isArray(req.body.assignees)) {
      const actorName = req.user.displayName || req.user.username;
      const newAssignees = req.body.assignees.map(a => a.toString()).filter(id => !prevAssignees.includes(id));
      for (const uid of newAssignees) {
        await createNotification({
          recipientId: uid,
          actorId: req.user._id,
          boardId: card.board,
          cardId: card._id,
          type: 'assign',
          message: `${actorName} назначил вас на «${card.title}»`
        });
      }
      if (newAssignees.length > 0) {
        await logActivity({
          boardId: card.board,
          cardId: card._id,
          cardTitle: card.title,
          userId: req.user._id,
          action: 'card_assigned'
        });
      }
    }

    if (req.body.priority !== undefined) {
      await logActivity({
        boardId: card.board,
        cardId: card._id,
        cardTitle: card.title,
        userId: req.user._id,
        action: 'card_priority',
        details: req.body.priority
      });
    }

    const populatedCard = await populateCard(Card.findById(card._id));

    global.io.in(`board:${card.board}`).emit('board:refresh', { boardId: card.board });
    res.json(populatedCard);
  } catch (error) {
    console.error('Card update error:', error);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// Upload attachment (member+)
router.post('/:id/attachments', auth, uploadAttachment.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Файл не загружен' });

    const card = await Card.findById(req.params.id);
    if (!card) return res.status(404).json({ message: 'Карточка не найдена' });

    const roleCheck = await checkRole(req.user._id, card.board, 'member');
    if (!roleCheck.allowed) return res.status(403).json({ message: roleCheck.message });

    const fileUrl = req.file.path && req.file.path.startsWith('http')
      ? req.file.path
      : `/uploads/attachments/${req.file.filename}`;

    const isImage = (req.file.mimetype || '').startsWith('image/');
    const originalName = Buffer.from(req.file.originalname || 'file', 'latin1').toString('utf8');

    card.attachments.push({
      name: originalName,
      url: fileUrl,
      mimeType: req.file.mimetype || '',
      size: req.file.size || 0,
      uploadedBy: req.user._id
    });

    // Auto-set cover image if card has none and uploaded file is an image
    if (isImage && !card.coverImage && req.body.setAsCover !== 'false') {
      card.coverImage = fileUrl;
    }

    await card.save();

    await logActivity({
      boardId: card.board,
      cardId: card._id,
      cardTitle: card.title,
      userId: req.user._id,
      action: 'attachment_added',
      details: originalName
    });

    const populatedCard = await populateCard(Card.findById(card._id));
    global.io.in(`board:${card.board}`).emit('board:refresh', { boardId: card.board });
    res.status(201).json(populatedCard);
  } catch (error) {
    console.error('Upload attachment error:', error);
    res.status(500).json({ message: 'Ошибка загрузки файла' });
  }
});

// Delete attachment (member+)
router.delete('/:id/attachments/:attachmentId', auth, async (req, res) => {
  try {
    const card = await Card.findById(req.params.id);
    if (!card) return res.status(404).json({ message: 'Карточка не найдена' });

    const roleCheck = await checkRole(req.user._id, card.board, 'member');
    if (!roleCheck.allowed) return res.status(403).json({ message: roleCheck.message });

    const att = card.attachments.id(req.params.attachmentId);
    if (!att) return res.status(404).json({ message: 'Вложение не найдено' });

    if (att.url && att.url.startsWith('/uploads/attachments/')) {
      const oldPath = path.join(__dirname, '..', att.url);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    if (card.coverImage === att.url) {
      card.coverImage = '';
    }

    card.attachments = card.attachments.filter(a => a._id.toString() !== req.params.attachmentId);
    await card.save();

    const populatedCard = await populateCard(Card.findById(card._id));
    global.io.in(`board:${card.board}`).emit('board:refresh', { boardId: card.board });
    res.json(populatedCard);
  } catch (error) {
    console.error('Delete attachment error:', error);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// Set/clear cover image (member+)
router.put('/:id/cover', auth, async (req, res) => {
  try {
    const card = await Card.findById(req.params.id);
    if (!card) return res.status(404).json({ message: 'Карточка не найдена' });

    const roleCheck = await checkRole(req.user._id, card.board, 'member');
    if (!roleCheck.allowed) return res.status(403).json({ message: roleCheck.message });

    card.coverImage = req.body.coverImage || '';
    await card.save();

    const populatedCard = await populateCard(Card.findById(card._id));
    global.io.in(`board:${card.board}`).emit('board:refresh', { boardId: card.board });
    res.json(populatedCard);
  } catch (error) {
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// Delete card (member+)
router.delete('/:id', auth, async (req, res) => {
  try {
    const card = await Card.findById(req.params.id);
    if (!card) return res.status(404).json({ message: 'Карточка не найдена' });

    const roleCheck = await checkRole(req.user._id, card.board, 'member');
    if (!roleCheck.allowed) return res.status(403).json({ message: roleCheck.message });

    const column = await Column.findById(card.column);
    if (column) {
      column.cards = column.cards.filter(c => c.toString() !== card._id.toString());
      await column.save();
    }

    // Clean up local attachment files
    for (const att of card.attachments || []) {
      if (att.url && att.url.startsWith('/uploads/attachments/')) {
        const oldPath = path.join(__dirname, '..', att.url);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
    }

    const boardId = card.board;
    const cardTitle = card.title;
    await Card.findByIdAndDelete(card._id);

    await logActivity({
      boardId,
      cardTitle,
      userId: req.user._id,
      action: 'card_deleted'
    });

    global.io.in(`board:${boardId}`).emit('board:refresh', { boardId });
    res.json({ message: 'Карточка удалена' });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// Move card (member+)
router.put('/:id/move', auth, async (req, res) => {
  try {
    const { sourceColumnId, destColumnId, newOrder } = req.body;
    const card = await Card.findById(req.params.id);
    if (!card) return res.status(404).json({ message: 'Карточка не найдена' });

    const roleCheck = await checkRole(req.user._id, card.board, 'member');
    if (!roleCheck.allowed) return res.status(403).json({ message: roleCheck.message });

    const sourceColumn = await Column.findById(sourceColumnId);
    if (sourceColumn) {
      sourceColumn.cards = sourceColumn.cards.filter(c => c.toString() !== card._id.toString());
      await sourceColumn.save();
    }

    const destColumn = await Column.findById(destColumnId);
    if (destColumn) {
      const safeOrder = typeof newOrder === 'number' ? Math.max(0, Math.min(newOrder, destColumn.cards.length)) : destColumn.cards.length;
      destColumn.cards.splice(safeOrder, 0, card._id);
      await destColumn.save();
    }

    card.column = destColumnId;
    card.order = newOrder || 0;
    await card.save();

    if (destColumn) {
      for (let i = 0; i < destColumn.cards.length; i++) {
        await Card.findByIdAndUpdate(destColumn.cards[i], { order: i });
      }
    }

    if (sourceColumnId !== destColumnId && destColumn) {
      await logActivity({
        boardId: card.board,
        cardId: card._id,
        cardTitle: card.title,
        userId: req.user._id,
        action: 'card_moved',
        details: `${sourceColumn?.title || ''} → ${destColumn.title}`
      });

      const actorName = req.user.displayName || req.user.username;
      for (const uid of card.assignees || []) {
        await createNotification({
          recipientId: uid,
          actorId: req.user._id,
          boardId: card.board,
          cardId: card._id,
          type: 'move',
          message: `${actorName} переместил «${card.title}» в «${destColumn.title}»`
        });
      }
    }

    global.io.in(`board:${card.board}`).emit('board:refresh', { boardId: card.board });
    res.json({ message: 'Карточка перемещена' });
  } catch (error) {
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// Add comment (viewer может комментировать)
router.post('/:id/comments', auth, async (req, res) => {
  try {
    const card = await Card.findById(req.params.id);
    if (!card) return res.status(404).json({ message: 'Карточка не найдена' });

    // Даже viewer может комментировать
    const board = await Board.findById(card.board);
    const isMember = board.members.some(m => m.user.toString() === req.user._id.toString());
    if (!isMember) return res.status(403).json({ message: 'Нет доступа' });

    const text = (req.body.text || '').trim();
    if (!text) return res.status(400).json({ message: 'Пустой комментарий' });

    card.comments.push({ user: req.user._id, text });
    await card.save();

    await logActivity({
      boardId: card.board,
      cardId: card._id,
      cardTitle: card.title,
      userId: req.user._id,
      action: 'comment_added',
      details: text.slice(0, 80)
    });

    // Notify @mentions first
    const mentionedIds = await notifyMentions({
      text,
      actor: req.user,
      board,
      card
    });

    // Notify assignees (avoid duplicate notification if already mentioned)
    const actorName = req.user.displayName || req.user.username;
    for (const uid of card.assignees || []) {
      if (mentionedIds.includes(uid.toString())) continue;
      await createNotification({
        recipientId: uid,
        actorId: req.user._id,
        boardId: card.board,
        cardId: card._id,
        type: 'comment',
        message: `${actorName} прокомментировал «${card.title}»`
      });
    }

    const populatedCard = await populateCard(Card.findById(card._id));

    global.io.in(`board:${card.board}`).emit('board:refresh', { boardId: card.board });
    res.json(populatedCard);
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

module.exports = router;
