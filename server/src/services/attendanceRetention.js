import { deleteFile } from './storageService.js';
import { prisma } from '../config/db.js';

const day = 86400000;

export async function purgeExpiredAttendancePhotos() {
  // Xóa ảnh quá 7 ngày, giữ bản ghi điểm danh. Lần chạy sau thử lại nếu đĩa gặp lỗi.
  const rows = await prisma.attendance.findMany({
    where: { checkedAt: { lt: new Date(Date.now() - 7 * day) }, photoUrl: { not: null } },
    select: { id: true, photoUrl: true },
  });
  for (const { id, photoUrl } of rows) {
    try {
      await deleteFile(photoUrl, 'attendance');
      await prisma.attendance.updateMany({ where: { id, photoUrl }, data: { photoUrl: null } });
    } catch (error) {
      console.error('Attendance photo cleanup:', error.code ?? error.message);
    }
  }
}

export function startAttendanceRetention() {
  async function run() {
    try { await purgeExpiredAttendancePhotos(); }
    catch (error) { console.error('Attendance retention:', error.code ?? error.message); }
    setTimeout(run, day).unref();
  }
  void run();
}
