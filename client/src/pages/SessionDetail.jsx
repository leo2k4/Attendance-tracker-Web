import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import QRDisplay from '../components/QRDisplay.jsx';
import AttendanceTable from '../components/AttendanceTable.jsx';
import { api, errorMessage } from '../services/api.js';

export default function SessionDetail() {
  const { id } = useParams();
  return <SessionView key={id} id={id} />;
}

function SessionView({ id }) {
  const [item, setItem] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [attendance, setAttendance] = useState(false);
  const path = '/sessions/' + id;

  useEffect(() => {
    const controller = new AbortController();
    api.get(path, { signal: controller.signal }).then(({ data }) => setItem(data.data))
      .catch((err) => { if (!controller.signal.aborted) setError(errorMessage(err)); });
    return () => controller.abort();
  }, [path]);

  async function toggle() {
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post(path + (item.status === 'open' ? '/close' : '/open'));
      setItem((current) => ({ ...current, ...data.data }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Link className="text-primary" to={item ? '/teacher/classes/' + item.classId + '?tab=sessions' : '/teacher'}>← Quay lại</Link>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {!item && !error && <p role="status">Đang tải buổi học…</p>}
      {item && (
        <>
          <h1 className="text-2xl font-semibold">{item.title}</h1>
          <p>{item.sessionDate.slice(0, 10)} · {item.periodTime.start}–{item.periodTime.end}</p>
          <p>Tọa độ {item.latitude}, {item.longitude} · Bán kính {item.radiusMeters} m</p>
          <div role="tablist" aria-label="Buổi học" className="flex gap-4 border-b">
            <button role="tab" aria-selected={!attendance} onClick={() => setAttendance(false)}>Mã QR</button>
            <button role="tab" aria-selected={attendance} onClick={() => setAttendance(true)}>Điểm danh</button>
          </div>
          {attendance ? <AttendanceTable sessionId={id} /> : <>
          <Button disabled={busy} onClick={toggle}>{item.status === 'open' ? 'Đóng điểm danh' : 'Mở điểm danh'}</Button>
          {item.status === 'open' && <QRDisplay sessionId={id} />}
          </>}
        </>
      )}
    </div>
  );
}
