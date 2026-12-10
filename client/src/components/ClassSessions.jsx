import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from './Button.jsx';
import Modal from './Modal.jsx';
import { api, errorMessage } from '../services/api.js';

const fields = [
  ['title', 'Tên buổi học', 'text', { maxLength: 200 }],
  ['session_date', 'Ngày học', 'date'],
  ['start_time', 'Giờ bắt đầu', 'time'],
  ['end_time', 'Giờ kết thúc', 'time'],
  ['lat', 'Vĩ độ', 'number', { min: -90, max: 90, step: 'any' }],
  ['lng', 'Kinh độ', 'number', { min: -180, max: 180, step: 'any' }],
  ['radius_meters', 'Bán kính (m)', 'number', { min: 1, max: 2147483647, defaultValue: 80 }],
];

export default function ClassSessions({ classId }) {
  const [items, setItems] = useState(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const path = '/classes/' + classId + '/sessions';

  useEffect(() => {
    const controller = new AbortController();
    api.get(path, { signal: controller.signal }).then(({ data }) => setItems(data.data))
      .catch((err) => { if (!controller.signal.aborted) setError(errorMessage(err)); });
    return () => controller.abort();
  }, [path]);

  async function create(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    for (const key of ['lat', 'lng', 'radius_meters']) values[key] = Number(values[key]);
    setBusy(true);
    setFormError('');
    try {
      const { data } = await api.post(path, values);
      setItems((current) => [...current, data.data].sort((a, b) =>
        a.sessionDate.localeCompare(b.sessionDate) || a.startTime.localeCompare(b.startTime)));
      setOpen(false);
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <Button disabled={!items} onClick={() => { setFormError(''); setOpen(true); }}>Tạo buổi học</Button>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {!items && !error && <p role="status">Đang tải buổi học…</p>}
      {items?.length === 0 && <p className="text-muted">Lớp chưa có buổi học.</p>}
      {items?.length > 0 && <ul className="grid gap-3">{items.map((item) => (
        <li key={item.id} className="rounded-card border bg-white p-4">
          <Link to={'/teacher/sessions/' + item.id} className="font-semibold text-primary">{item.title}</Link>
          <p className="text-sm text-muted">{item.sessionDate.slice(0, 10)} · {item.startTime.slice(11, 16)}–{item.endTime.slice(11, 16)}</p>
        </li>
      ))}</ul>}
      {open && <Modal title="Tạo buổi học" onClose={() => { if (!busy) setOpen(false); }}>
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={create}>
          {fields.map(([name, label, type, options]) => (
            <label key={name}>{label}<input className="field" name={name} type={type} required {...options} /></label>
          ))}
          {formError && <p role="alert" className="text-red-700 sm:col-span-2">{formError}</p>}
          <Button className="sm:col-span-2" type="submit" disabled={busy}>Tạo buổi học</Button>
        </form>
      </Modal>}
    </div>
  );
}
