import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function auth(req, _res, next) {
  const token = /^Bearer (\S+)$/i.exec(req.get('Authorization') || '')?.[1];
  try {
    if (!env.jwtSecret) {
      return next(Object.assign(new Error('JWT chưa được cấu hình'), { status: 503 }));
    }
    const { id, role, email } = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
    if (!id || !email || !['student', 'teacher'].includes(role)) throw new Error();
    req.user = { id, role, email };
  } catch {
    return next(Object.assign(new Error('Phiên đăng nhập không hợp lệ hoặc đã hết hạn'), { status: 401 }));
  }
  next();
}

export function requireRole(role) {
  return (req, _res, next) => {
    if (req.user.role !== role) {
      return next(Object.assign(new Error('Bạn không có quyền thực hiện thao tác này'), { status: 403 }));
    }
    next();
  };
}
