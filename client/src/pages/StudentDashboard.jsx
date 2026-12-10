import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Button from '../components/Button.jsx';
import ClassCard from '../components/ClassCard.jsx';
import Toast from '../components/Toast.jsx';
import { api, errorMessage } from '../services/api.js';

export default function StudentDashboard() {
  const [params, setParams] = useSearchParams();
  const [code, setCode] = useState(params.get('join') || '');
  const [items, setItems] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api.get('/classes', { signal: controller.signal }).then(({ data }) => setItems(data.data))
      .catch((error) => { if (!controller.signal.aborted) setLoadError(errorMessage(error)); });
    return () => controller.abort();
  }, []);

  async function join(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/classes/join', { class_code: code });
      setItems((current) => [data.data, ...current.filter((item) => item.id !== data.data.id)]);
      setNotice({ message: `Đã tham gia lớp ${data.data.name}` });
      setCode('');
      setParams({}, { replace: true });
    } catch (error) {
      setNotice({ error: true, message: errorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <ChatBox classes={items} />
      <h1 className="mb-6 text-2xl font-semibold">Lớp đã tham gia</h1>
      <Link to="/student/checkin" className="mb-4 inline-block rounded-button bg-primary px-4 py-2 text-white">Điểm danh</Link>
      <form onSubmit={join} className="mb-6 flex flex-wrap items-end gap-3">
        <label>Mã lớp
          <input className="field uppercase" value={code} onChange={(event) => setCode(event.target.value.toUpperCase())}
            required maxLength={6} pattern="[A-Za-z0-9]{6}" autoComplete="off" />
        </label>
        <Button type="submit" disabled={busy || !items}>Tham gia lớp</Button>
      </form>
      {!items && <p role={loadError ? 'alert' : 'status'}>{loadError || 'Đang tải danh sách lớp…'}</p>}
      {items?.length === 0 && <p className="text-muted">Bạn chưa tham gia lớp nào.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items?.map((item) => <ClassCard key={item.id} item={item} />)}
      </div>
      <Toast notice={notice} onClose={() => setNotice(null)} />
    </>
  );
}
import ChatBox from '../components/ChatBox.jsx';
