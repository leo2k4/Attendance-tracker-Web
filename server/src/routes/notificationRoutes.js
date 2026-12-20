import { Router } from 'express';
import { prisma } from '../config/db.js';
import { auth } from '../middleware/auth.js';

export const notificationRoutes = Router();
notificationRoutes.use(auth, (_req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});

notificationRoutes.get('/', async (req, res) => {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 20);
  if (!Number.isInteger(page) || page < 1 || page > 1000000 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw Object.assign(new Error('Thông số phân trang không hợp lệ'), { status: 400 });
  }
  const items = await prisma.notification.findMany({
    where: { userId: req.user.id }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    skip: (page - 1) * limit, take: limit + 1,
  });
  res.json({ success: true, data: { items: items.slice(0, limit), page, hasMore: items.length > limit } });
});

notificationRoutes.get('/unread-count', async (req, res) => {
  const count = await prisma.notification.count({ where: { userId: req.user.id, isRead: false } });
  res.json({ success: true, data: { count } });
});

notificationRoutes.post('/read-all', async (req, res) => {
  await prisma.notification.updateMany({ where: { userId: req.user.id, isRead: false }, data: { isRead: true } });
  res.json({ success: true });
});

notificationRoutes.patch('/:id/read', async (req, res) => {
  const { id } = req.params;
  if (!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(id)) {
    throw Object.assign(new Error('ID thông báo không hợp lệ'), { status: 400 });
  }
  const item = await prisma.notification.update({
    where: { id, userId: req.user.id }, data: { isRead: true },
  });
  res.json({ success: true, data: item });
});
