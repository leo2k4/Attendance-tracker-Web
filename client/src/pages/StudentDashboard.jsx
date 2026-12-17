import Checkin from '../pages/Checkin.jsx';
import { useEffect, useState } from 'react';
import ClassCard from '../components/ClassCard.jsx';
import { api, errorMessage } from '../services/api.js';
import Button from '../components/Button.jsx';
import ChatBox from '../components/ChatBox.jsx';

export default function StudentDashboard() {
  const [items, setItems] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [code, setCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);
  async function join(event) {
    event.preventDefault(); setJoining(true); setJoinError('');
    try {
      const { data } = await api.post('/classes/join', { class_code: code.trim().toUpperCase() });
      setItems((current) => [data.data, ...(current ?? []).filter((item) => item.id !== data.data.id)]);
      setCode('');
    } catch (error) { setJoinError(errorMessage(error)); }
    finally { setJoining(false); }
  }

  useEffect(() => {
    const controller = new AbortController();
    api.get('/classes', { signal: controller.signal }).then(({ data }) => setItems(data.data))
      .catch((error) => { if (!controller.signal.aborted) setLoadError(errorMessage(error)); });
    return () => controller.abort();
  }, []);

  return (
    <>
      <ChatBox classes={items} />
      <h1 className="mb-6 text-2xl font-semibold">Lớp đã tham gia</h1>
      <Checkin compact onJoined={(item) => setItems((current) => [item, ...(current ?? []).filter((entry) => entry.id !== item.id)])} />
      <form onSubmit={join} className="my-4 flex max-w-md items-end gap-2">
        <label className="min-w-0 flex-1">Nhập mã lớp<input className="field uppercase" value={code}
          onChange={(event) => setCode(event.target.value)} maxLength={6} required /></label>
        <Button type="submit" disabled={joining}>Tham gia</Button>
      </form>
      {joinError && <p role="alert" className="text-red-700">{joinError}</p>}
      {!items && <p role={loadError ? 'alert' : 'status'}>{loadError || 'Đang tải danh sách lớp…'}</p>}
      {items?.length === 0 && <p className="text-muted">Bạn chưa tham gia lớp nào.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items?.map((item) => <ClassCard key={item.id} item={item} />)}
      </div>
    </>
  );
}