import { Router } from 'express';
import { authRoutes } from './authRoutes.js';
import { classRoutes } from './classRoutes.js';
import { sessionRoutes } from './sessionRoutes.js';
import { assignmentRoutes } from './assignmentRoutes.js';
import { materialRoutes } from './materialRoutes.js';
import { chatRoutes } from './chatRoutes.js';
import { userRoutes } from './userRoutes.js';
import { notificationRoutes } from './notificationRoutes.js';
import { auth, requireRole } from '../middleware/auth.js';
import { gradeSubmission } from '../controllers/assignmentController.js';

export const router = Router();

router.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok' } });
});
router.use('/auth', authRoutes);
router.use('/classes', classRoutes);
router.use('/sessions', sessionRoutes);
router.use('/assignments', assignmentRoutes);
router.use('/materials', materialRoutes);
router.use('/chat', chatRoutes);
router.use('/users', userRoutes);
router.use('/notifications', notificationRoutes);
router.put('/submissions/:id/grade', auth, requireRole('teacher'), gradeSubmission);
