import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../services/api.js';
import Modal from './Modal.jsx';
import Button from './Button.jsx';

const root = '/notifications';
const emptyPage = { items: [], page: 0, hasMore: false };
const uuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;

function destination(data, teacher) {
  if (uuid.test(data.assignment_id)) return '/assignments/' + data.assignment_id;
  if (uuid.test(data.session_id)) return teacher ? '/teacher/sessions/' + data.session_id : '/student/checkin';
  if (uuid.test(data.class_id)) {
    return (teacher ? '/teacher/classes/' : '/student/classes/') + data.class_id +
      (uuid.test(data.material_id) ? '?tab=materials' : '');
  }
  return null;
}

export default function NotificationBell({ teacher }) {
  const navigate = useNavigate();
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [list, setList] = useState(emptyPage);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const countRequest = useRef(0);

  async function refreshCount(signal) {
    const request = ++countRequest.current;
    try {
      const { data } = await api.get(root + '/unread-count', { signal });
      if (!signal?.aborted && request === countRequest.current) setCount(data.data.count);
    } catch { /* Lượt polling kế tiếp sẽ thử lại. */ }
  }

  useEffect(() => {
    const controller = new AbortController();
    refreshCount(controller.signal);
    const timer = setInterval(() => refreshCount(controller.signal), 30000);
    return () => { controller.abort(); clearInterval(timer); };
  }, []);

  async function load(page) {
    setBusy(true);
    setError('');
    try {
      const { data } = await api.get(root, { params: { page } });
      setList((current) => ({ ...data.data, items: page === 1 ? data.data.items
        : [...new Map([...current.items, ...data.data.items].map((item) => [item.id, item])).values()] }));
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }

  async function mark(item) {
    setBusy(true);
    setError('');
    try {
      if (!item) await api.post(root + '/read-all');
      else if (!item.isRead) await api.patch(root + '/' + item.id + '/read');
      setList((current) => ({ ...current, items: current.items.map((row) =>
        !item || row.id === item.id ? { ...row, isRead: true } : row) }));
      void refreshCount();
      const path = item && destination(item.data ?? {}, teacher);
      if (path) { setOpen(false); navigate(path); }
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }

  return <>
    <button type="button" className="relative min-h-11 min-w-11 rounded-button border px-2"
      aria-label={`Thông báo, ${count} chưa đọc`} onClick={() => { setOpen(true); load(1); }}>
      <span aria-hidden="true">🔔</span>
      {!!count && <span className="absolute -right-1 -top-1 rounded-full bg-red-700 px-1.5 text-xs text-white">{count > 99 ? '99+' : count}</span>}
    </button>
    {open && <Modal title="Thông báo" onClose={() => setOpen(false)}>
      <Button disabled={busy || !count} onClick={() => mark(null)}>Đánh dấu tất cả đã đọc</Button>
      {busy && <p role="status">Đang cập nhật…</p>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {!busy && !error && !list.items.length && <p className="mt-3 text-muted">Bạn chưa có thông báo.</p>}
      <ul className="my-3 space-y-2">
        {list.items.map((item) => <li key={item.id}>
          <button type="button" disabled={busy} className="w-full rounded-card border bg-background p-3 text-left"
            onClick={() => mark(item)}>
            <span className="block break-words font-semibold">{item.title}</span>
            <span className="block break-words">{item.message}</span>
            <span className="text-sm text-muted">{new Date(item.createdAt).toLocaleString('vi-VN')} · {item.isRead ? 'Đã đọc' : 'Chưa đọc'}</span>
          </button>
        </li>)}
      </ul>
      {list.hasMore && <Button disabled={busy} onClick={() => load(list.page + 1)}>Xem thêm</Button>}
    </Modal>}
  </>;
}
