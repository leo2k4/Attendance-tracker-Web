import { Router } from 'express';
import { auth, requireRole } from '../middleware/auth.js';
import { uploadAttendancePhoto } from '../middleware/upload.js';
import { attendancePhoto, checkin, listAttendance, manualAttendance } from '../controllers/attendanceController.js';
import { getSession, getSessionQr, setSessionStatus } from '../controllers/sessionController.js';

export const sessionRoutes = Router();
const teacher = requireRole('teacher');

sessionRoutes.use(auth);
sessionRoutes.post('/:id/checkin', requireRole('student'), uploadAttendancePhoto, checkin);
sessionRoutes.get('/:id/attendance', teacher, listAttendance);
sessionRoutes.post('/:id/attendance/manual', teacher, manualAttendance);
sessionRoutes.get('/:id/attendance/:recordId/photo', teacher, attendancePhoto);
sessionRoutes.get('/:id', getSession);
sessionRoutes.post('/:id/open', teacher, setSessionStatus('open'));
sessionRoutes.post('/:id/close', teacher, setSessionStatus('closed'));
sessionRoutes.get('/:id/qr', teacher, getSessionQr);
