export function detectRole(email) {
  const match = typeof email === 'string' && /^([a-z0-9._+-]+)@ictu\.edu\.vn$/i.exec(email);
  if (!match) throw Object.assign(new Error('Cần dùng email ICTU hợp lệ'), { status: 403 });
  if (/\d/.test(match[1])) return 'student';
  if (/^[a-z]+$/i.test(match[1])) return 'teacher';
  throw Object.assign(new Error('Email ICTU không đúng định dạng'), { status: 403 });
}
