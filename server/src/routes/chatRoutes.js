import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { chatQuery } from '../services/aiService.js';

export const chatRoutes = Router();
chatRoutes.post('/query', auth, async (req, res) => {
  const { message, class_id: classId } = req.body ?? {};
  if (typeof message !== 'string' || !message.trim() || message.length > 1000
      || typeof classId !== 'string' || !/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(classId)) {
    throw Object.assign(new Error('Chọn lớp và nhập câu hỏi tối đa 1.000 ký tự'), { status: 400 });
  }
  res.json({ success: true, data: await chatQuery(message.trim(), classId, req.user.id) });
});
