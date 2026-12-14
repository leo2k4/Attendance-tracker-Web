import { useEffect, useState } from 'react';
import { api, errorMessage } from '../services/api.js';
import Modal from './Modal.jsx';
import Button from './Button.jsx';

const labels = { present: 'Đã điểm danh', pending: 'Chưa điểm danh', manual: 'Đã điểm danh (thủ công)',
  absent: 'Chưa điểm danh (vắng)', late: 'Đã điểm danh (đi trễ)', no_photo: 'Đã điểm danh (thiếu ảnh)' };

function Photo({ path, onOpen }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl;
    api.get(path, { responseType: 'blob', signal: controller.signal }).then(({ data }) => {
      if (controller.signal.aborted) return;
      objectUrl = URL.createObjectURL(data);
      setUrl(objectUrl);
    }).catch(() => {});
    return () => { controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [path]);
  if (!url) return '—';
  return <button type="button" onClick={() => onOpen(url)} aria-label="Xem ảnh điểm danh">
    <img src={url} alt="Ảnh điểm danh" className="h-12 w-16 rounded object-cover" />
  </button>;
}

export default function AttendanceTable({ sessionId }) {
  const [attendance, setAttendance] = useState(null);
  const items = attendance && [...attendance.attended, ...attendance.not_attended];
  const [photo, setPhoto] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const path = '/sessions/' + sessionId + '/attendance';

  useEffect(() => {
    const controller = new AbortController();
    let timer;
    async function refresh() {
      try {
        const { data } = await api.get(path, { signal: controller.signal });
        if (!controller.signal.aborted) {
          setAttendance(data.data);
          setError('');
        }
      } catch (err) {
        if (!controller.signal.aborted) setError(errorMessage(err));
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(refresh, 7000);
      }
    }
    if (!busy) refresh();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [path, busy]);

  async function manual(studentId) {
    setBusy(true);
    setError('');
    try {
      await api.post(path + '/manual', { student_id: studentId });
      const { data } = await api.get(path);
      setAttendance(data.data);
    } catch (err) {
      setError(errorMessage(err));
    } finally { setBusy(false); }
  }

  return <>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {!items && !error && <p role="status">Đang tải danh sách…</p>}
    {items?.length === 0 && <p>Lớp chưa có sinh viên.</p>}
    {!!items?.length && <div className="overflow-x-auto"><table className="mobile-cards w-full text-left text-sm">
      <thead><tr>{['MSSV', 'Họ tên', 'Trạng thái', 'Giờ điểm danh', 'Ảnh', 'Thao tác'].map((label) =>
        <th key={label} scope="col" className="p-2">{label}</th>)}</tr></thead>
      <tbody>{items.map((item) => <tr key={item.id} className="border-t">
        <td data-label="MSSV" className="p-2">{item.studentCode}</td><td data-label="Họ tên" className="p-2">{item.fullName}</td>
        <td data-label="Trạng thái" className="p-2">{labels[item.status] ?? item.status}</td>
        <td data-label="Giờ điểm danh" className="p-2">{item.checked_at ? new Date(item.checked_at).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : '—'}</td>
        <td data-label="Ảnh" className="p-2">{item.photo_url ? <Photo path={item.photo_url} onOpen={setPhoto} /> : '—'}</td>
        <td className="p-2">{item.studentId && ['pending', 'absent'].includes(item.status) &&
          <Button disabled={busy} onClick={() => manual(item.studentId)}>Điểm danh thủ công</Button>}</td>
      </tr>)}</tbody>
    </table></div>}
    {photo && <Modal title="Ảnh điểm danh" onClose={() => setPhoto('')}>
      <img src={photo} alt="Ảnh điểm danh" className="w-full" />
    </Modal>}
  </>;
}
