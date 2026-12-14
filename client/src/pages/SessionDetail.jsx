import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import QRDisplay from '../components/QRDisplay.jsx';
import AttendanceTable from '../components/AttendanceTable.jsx';
import { sessionShifts } from '../services/sessionShifts.js';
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
  const qrDialog = useRef(null);
  const path = '/sessions/' + id;
  const start = item?.periodTime.start;
  const shift = sessionShifts.find((entry) => start >= entry.start && start < entry.end);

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

  async function showQr() {
    setAttendance(true);
    if (item.status !== 'open') {
      setBusy(true);
      setError('');
      try {
        const { data } = await api.post(path + '/open');
        setItem((current) => ({ ...current, ...data.data }));
      } catch (err) {
        setError(errorMessage(err));
        return;
      } finally { setBusy(false); }
    }
    if (qrDialog.current && !qrDialog.current.open) {
      qrDialog.current.showModal();
      setPresenting(true);
    }
  }
  const [presenting, setPresenting] = useState(false);

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Link className="text-primary" to={item ? '/teacher/classes/' + item.classId + '?tab=sessions' : '/teacher'}>← Quay lại</Link>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {!item && !error && <p role="status">Đang tải buổi học…</p>}
      {item && (
        <>
          <h1 className="text-2xl font-semibold">{item.title}</h1>
          <p>{item.sessionDate.slice(0, 10)} · {shift && shift.label + ', '}{start}–{item.periodTime.end}</p>
          <p>Tọa độ {item.latitude}, {item.longitude} · Bán kính {item.radiusMeters} m</p>
          <div className="flex flex-wrap gap-2">
            <Button disabled={busy} onClick={showQr}>Điểm danh</Button>
            <Button onClick={() => setAttendance((value) => !value)} aria-expanded={attendance}>Danh sách điểm danh</Button>
            {item.status === 'open' && <Button disabled={busy} onClick={toggle}>Đóng điểm danh</Button>}
          </div>
          {attendance && <AttendanceTable sessionId={id} />}
          <dialog ref={qrDialog} onClose={() => setPresenting(false)} aria-label="Mã QR điểm danh"
            className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-auto bg-slate-950 p-4 text-white backdrop:bg-slate-950">
            <div className="flex min-h-full flex-col">
              <Button className="self-end" onClick={() => qrDialog.current.close()}>Đóng</Button>
              <div className="grid flex-1 place-items-center py-2">{presenting && <QRDisplay sessionId={id} />}</div>
            </div>
          </dialog>
        </>
      )}
    </div>
  );
}
