export function errorHandler(error, req, res, next) {
  const status = error.status ?? 500;
  if (status >= 500 && error.code !== 'P2025') console.error(error);
  if (res.headersSent) return next(error);

  if (error.name === 'MulterError') {
    const tooLarge = error.code === 'LIMIT_FILE_SIZE';
    const limit = req.path.endsWith('/checkin') ? 5 : /\/(submit|materials|assignments)$/.test(req.path) ? 10 : 2;
    const message = tooLarge ? `Tệp vượt quá ${limit} MB` : 'Tệp hoặc dữ liệu tải lên không hợp lệ';
    return res.status(tooLarge ? 413 : 400).json({ success: false, message });
  }

  if (error.code === 'P2025') {
    return res.status(404).json({ success: false, message: 'Không tìm thấy dữ liệu' });
  }

  const message = status === 500 ? 'Lỗi máy chủ' : error.message;
  return res.status(status).json({ success: false, message, ...(status === 400 && error.data && { data: error.data }) });
}
