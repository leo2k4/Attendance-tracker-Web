import { useState } from 'react';
import { api, errorMessage } from '../services/api.js';
import Button from './Button.jsx';
import Modal from './Modal.jsx';

export default function MemberModal({ classId, member, onClose, onSaved }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function save(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const path = '/classes/' + classId + '/members';
    setBusy(true);
    setError('');
    try {
      if (member.remove) await api.delete(path + '/' + member.id);
      else if (member.id) await api.put(path + '/' + member.id, data);
      else await api.post(path, data);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally { setBusy(false); }
  }
  return <Modal title={member.remove ? 'Xóa thành viên' : member.id ? 'Sửa thành viên' : 'Thêm học sinh'}
    onClose={() => { if (!busy) onClose(); }}>
    <form className="grid gap-3" onSubmit={save}>
      {member.remove ? <p>Xóa {member.fullName} khỏi lớp? Lịch sử điểm danh vẫn được lưu.</p> : <>
        <label>MSSV<input className="field" name="studentCode" required maxLength={100} defaultValue={member.studentCode} /></label>
        <label>Họ tên<input className="field" name="fullName" required maxLength={200} defaultValue={member.fullName} /></label>
        <label>Email<input className="field" name="email" type="email" required maxLength={254} defaultValue={member.email} /></label>
      </>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <Button type="submit" disabled={busy}>{member.remove ? 'Xác nhận xóa' : 'Lưu'}</Button>
    </form>
  </Modal>;
}
