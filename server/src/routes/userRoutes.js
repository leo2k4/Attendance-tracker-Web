import { Router } from 'express';
import { prisma } from '../config/db.js';
import { auth } from '../middleware/auth.js';

export const userRoutes = Router();
const keys = ['email', 'commentsOnPosts', 'mentions', 'privateComments', 'classPosts',
  'returnedGrades', 'invitations', 'deadlineReminders'];
const invalid = () => Object.assign(new Error('Cài đặt thông báo không hợp lệ'), { status: 400 });
const defaultSettings = {
  email: false, commentsOnPosts: true, mentions: true, privateComments: true,
  classPosts: true, returnedGrades: true, invitations: true, deadlineReminders: true, classes: {},
};

userRoutes.use(auth);
userRoutes.get('/me/notifications', async (req, res) => {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: req.user.id }, select: { notificationSettings: true },
  });
  const data = { ...defaultSettings, ...(user.notificationSettings ?? {}),
    classes: user.notificationSettings?.classes ?? {} };
  console.log('notification settings loaded:', req.user.id, data);
  res.set('Cache-Control', 'private, no-store').json({ success: true, data });
});

userRoutes.put('/me/notifications', async (req, res) => {
  console.log('PUT payload:', req.body);
  const { classes, ...settings } = req.body ?? {};
  if (keys.some((key) => typeof settings[key] !== 'boolean') ||
      !classes || typeof classes !== 'object' || Array.isArray(classes) ||
      Object.entries(classes).some(([id, value]) =>
        !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) || typeof value !== 'boolean')) throw invalid();
  const enrolled = await prisma.class.findMany({
    where: { members: { some: { studentId: req.user.id } }, id: { in: Object.keys(classes) } },
    select: { id: true },
  });
  const data = Object.fromEntries(keys.map((key) => [key, settings[key]]));
  data.classes = Object.fromEntries(enrolled.map(({ id }) => [id, classes[id]]));
  const saved = await prisma.user.update({
    where: { id: req.user.id }, data: { notificationSettings: data },
    select: { notificationSettings: true },
  });
  console.log('saved settings:', saved.notificationSettings);
  res.json({ success: true, data: saved.notificationSettings });
});
