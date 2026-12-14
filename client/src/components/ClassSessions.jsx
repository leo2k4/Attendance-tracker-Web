import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from './Button.jsx';
import Modal from './Modal.jsx';
import { api, errorMessage } from '../services/api.js';
import { sessionShifts } from '../services/sessionShifts.js';

const fields = [
  ['title', 'Tên buổi học', 'text', { maxLength: 200 }],
  ['session_date', 'Ngày học', 'date'],
  ['radius_meters', 'Bán kính (m)', 'number', { min: 1, max: 2147483647, defaultValue: 80 }],
];

export default function ClassSessions({ classId }) {
  const [items, setItems] = useState(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [shift, setShift] = useState(sessionShifts[0]);
  const [position, setPosition] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [manual, setManual] = useState(false);
  const path = '/classes/' + classId + '/sessions';

  useEffect(() => {
    const controller = new AbortController();
    api.get(path, { signal: controller.signal }).then(({ data }) => setItems(data.data))
      .catch((err) => { if (!controller.signal.aborted) setError(errorMessage(err)); });
    return () => controller.abort();
  }, [path]);

  function locate() {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('Thiết bị không hỗ trợ định vị. Bạn có thể nhập thủ công.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setPosition({ latitude: coords.latitude, longitude: coords.longitude });
      setManual(false);
      setLocating(false);
    }, (err) => {
      setLocationError(err.code === 1
        ? 'Quyền vị trí bị từ chối. Hãy cấp quyền hoặc nhập thủ công.'
        : 'Không lấy được vị trí. Hãy thử lại hoặc nhập thủ công.');
      setLocating(false);
    }, { enableHighAccuracy: true, timeout: 15000 });
  }

  async function create(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    if (!manual && !position) {
      setFormError('Hãy lấy vị trí hiện tại hoặc nhập tọa độ thủ công.');
      return;
    }
    const coordinates = manual
      ? { latitude: Number(values.latitude), longitude: Number(values.longitude) }
      : position;
    Object.assign(values, coordinates, { radius_meters: Number(values.radius_meters) });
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
      <Button disabled={!items} onClick={() => {
        setFormError('');
        setLocationError('');
        setPosition(null);
        setManual(false);
        setShift(sessionShifts[0]);
        setOpen(true);
      }}>Tạo buổi học</Button>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {!items && !error && <p role="status">Đang tải buổi học…</p>}
      {items?.length === 0 && <p className="text-muted">Lớp chưa có buổi học.</p>}
      {items?.length > 0 && <ul className="grid gap-3">{items.map((item) => (
        <li key={item.id} className="rounded-card border bg-white p-4">
          <Link to={'/teacher/sessions/' + item.id} className="font-semibold text-primary">{item.title}</Link>
          <p className="text-sm text-muted">{item.sessionDate.slice(0, 10)} · {item.startTime.slice(11, 16)}–{item.endTime.slice(11, 16)}</p>
        </li>
      ))}</ul>}
      {open && <Modal title="Tạo buổi học" onClose={() => { if (!busy && !locating) setOpen(false); }}>
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={create}>
          {fields.map(([name, label, type, options]) => (
            <label key={name}>{label}<input className="field" name={name} type={type} required {...options} /></label>
          ))}
          <label>Ca học<select className="field" value={shift.label}
            onChange={(event) => setShift(sessionShifts.find((item) => item.label === event.target.value))}>
            {sessionShifts.map((item) => <option key={item.label}>{item.label}</option>)}
          </select></label>
          <p className="self-end text-sm text-muted">Tiết 1–3 · {shift.start}–{shift.firstThreeEnd}</p>
          <label>Giờ bắt đầu<input key={shift.label} className="field" name="start_time" type="time" defaultValue={shift.start} required /></label>
          <label>Giờ kết thúc<input key={shift.label} className="field" name="end_time" type="time" defaultValue={shift.end} required /></label>
          <div className="space-y-2 sm:col-span-2">
            <div className="flex flex-wrap gap-2">
              <Button onClick={locate} disabled={locating || busy}>{locating ? 'Đang lấy vị trí…' : 'Lấy vị trí hiện tại'}</Button>
              <button type="button" className="min-h-11 px-2 text-primary" aria-expanded={manual}
                disabled={locating || busy} onClick={() => setManual(!manual)}>Nhập thủ công</button>
            </div>
            {position && !manual && <p role="status">Đã lấy vị trí · {position.latitude.toFixed(5)}, {position.longitude.toFixed(5)}</p>}
            {locationError && <p role="alert" className="text-red-700">{locationError}</p>}
            {manual && <div className="grid gap-3 sm:grid-cols-2">
              <label>Vĩ độ<input className="field" name="latitude" type="number" min="-90" max="90" step="any" defaultValue={position?.latitude} required /></label>
              <label>Kinh độ<input className="field" name="longitude" type="number" min="-180" max="180" step="any" defaultValue={position?.longitude} required /></label>
            </div>}
          </div>
          {formError && <p role="alert" className="text-red-700 sm:col-span-2">{formError}</p>}
          <Button className="sm:col-span-2" type="submit" disabled={busy || locating}>Tạo buổi học</Button>
        </form>
      </Modal>}
    </div>
  );
}
