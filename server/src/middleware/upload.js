import multer from 'multer';

export const uploadAttendancePhoto = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 4, fieldSize: 1024 },
  fileFilter(_req, file, callback) {
    if (['image/jpeg', 'image/png'].includes(file.mimetype)) return callback(null, true);
    callback(Object.assign(new Error('Ảnh điểm danh phải là JPG hoặc PNG'), { status: 400 }));
  },
}).single('photo');

export const uploadRoster = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 0 },
}).single('file');
