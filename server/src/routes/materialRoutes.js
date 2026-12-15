import { Router } from 'express';
import { auth, requireRole } from '../middleware/auth.js';
import { deleteMaterial, downloadMaterial, summarize } from '../controllers/materialController.js';

export const materialRoutes = Router();
materialRoutes.use((req, _res, next) => {
  console.log('materials route', req.method, req.originalUrl);
  next();
});
materialRoutes.use(auth);
materialRoutes.delete('/:id', requireRole('teacher'), deleteMaterial);
materialRoutes.get('/:id/file', downloadMaterial);
materialRoutes.post('/:id/summarize', summarize);
