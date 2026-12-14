import Checkin from '../pages/Checkin.jsx';
import { useEffect, useState } from 'react';
import ClassCard from '../components/ClassCard.jsx';
import { api, errorMessage } from '../services/api.js';

export default function StudentDashboard() {
  const [items, setItems] = useState(null);
  const [loadError, setLoadError] = useState('');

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
      {!items && <p role={loadError ? 'alert' : 'status'}>{loadError || 'Đang tải danh sách lớp…'}</p>}
      {items?.length === 0 && <p className="text-muted">Bạn chưa tham gia lớp nào.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items?.map((item) => <ClassCard key={item.id} item={item} />)}
      </div>
    </>
  );
}
import ChatBox from '../components/ChatBox.jsx';
