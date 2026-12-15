import { Router } from 'express';
import multer from 'multer';
import { auth, requireRole } from '../middleware/auth.js';
import * as assignments from '../controllers/assignmentController.js';

export const assignmentRoutes = Router();
const teacher = requireRole('teacher');
const student = requireRole('student');
const upload = multer({ limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 0 } }).single('file');

assignmentRoutes.use(auth);
assignmentRoutes.get('/:id', assignments.getAssignment);
assignmentRoutes.get('/:id/attachment', assignments.downloadAttachment);
assignmentRoutes.put('/:id', teacher, assignments.updateAssignment);
assignmentRoutes.delete('/:id', teacher, assignments.deleteAssignment);
assignmentRoutes.post('/:id/submit', student, upload, assignments.submit);
assignmentRoutes.get('/:id/my-submission', student, assignments.mySubmission);
assignmentRoutes.get('/:id/submissions', teacher, assignments.listSubmissions);
assignmentRoutes.get('/:id/submissions/:submissionId/file', assignments.downloadSubmission);
