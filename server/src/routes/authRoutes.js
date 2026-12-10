import { Router } from 'express';
import { googleLogin, me } from '../controllers/authController.js';
import { auth } from '../middleware/auth.js';

export const authRoutes = Router();
authRoutes.post('/google', googleLogin);
authRoutes.get('/me', auth, me);
