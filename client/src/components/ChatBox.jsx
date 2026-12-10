import { useState } from 'react';
import Button from './Button.jsx';
import { api, errorMessage } from '../services/api.js';

export default function ChatBox({ classes, teacher }) {
  const [open, setOpen] = useState(false);
  const [classId, setClassId] = useState('');
  const [message, setMessage] = useState('');
  const [history, setHistory] = useState([]);
  const [busy, setBusy] = useState(false);
  const selected = classes?.find((item) => item.id === classId)?.id ?? classes?.[0]?.id ?? '';
  const suggestions = teacher ? ['Buổi gần nhất vắng ai?', 'Tỷ lệ điểm danh của lớp là bao nhiêu?']
    : ['Tôi đã vắng bao nhiêu buổi?', 'Điểm danh của tôi theo từng buổi?'];

  async function send(event) {
    event.preventDefault();
    if (!selected || !message.trim() || busy) return;
    const question = message.trim();
    setBusy(true);
    setMessage('');
    try {
      const { data } = await api.post('/chat/query', { message: question, class_id: selected });
      setHistory((current) => [...current, { question, answer: data.data.answer }]);
    } catch (error) {
      setHistory((current) => [...current, { question, answer: errorMessage(error), error: true }]);
    } finally {
      setBusy(false);
    }
  }

  return <div className="fixed bottom-4 right-4 z-20 flex flex-col items-end gap-2">
    {open && <section aria-label="Chat dữ liệu lớp" className="max-h-[calc(100dvh-5rem)] w-[min(24rem,calc(100vw-2rem))] space-y-3 overflow-y-auto rounded-card border bg-white p-4 shadow-lg">
      <label>Lớp<select className="field" value={selected} disabled={busy || !selected}
        onChange={(event) => { setClassId(event.target.value); setHistory([]); }}>
        {!selected && <option value="">Chưa có lớp</option>}
        {classes?.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.classCode}</option>)}
      </select></label>
      <div role="log" className="max-h-[35vh] space-y-3 overflow-auto">
        {history.map((entry, index) => <div key={index} className="break-words rounded bg-background p-2">
          <p className="font-medium">{entry.question}</p>
          <p className={entry.error ? 'text-red-700' : 'whitespace-pre-wrap'}>{entry.answer}</p>
        </div>)}
        {busy && <p role="status">Đang truy vấn…</p>}
      </div>
      <div className="flex flex-wrap gap-2">{suggestions.map((question) =>
        <button type="button" key={question} disabled={busy} className="rounded border px-2 py-1 text-sm text-primary"
          onClick={() => setMessage(question)}>{question}</button>)}</div>
      <form className="flex items-end gap-2" onSubmit={send}>
        <input className="field min-w-0" aria-label="Câu hỏi" placeholder="Hỏi về lớp này" maxLength={1000}
          value={message} onChange={(event) => setMessage(event.target.value)} />
        <Button type="submit" disabled={busy || !selected || !message.trim()}>Gửi</Button>
      </form>
    </section>}
    <Button aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Đóng chat' : 'Chat dữ liệu lớp'}</Button>
  </div>;
}
