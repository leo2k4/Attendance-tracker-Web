import { useState } from 'react';
import Modal from './Modal.jsx';
import Button from './Button.jsx';
import { api, errorMessage } from '../services/api.js';

export default function GradeModal({ row, maxScore, onClose, onSaved }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const score = Number(form.get('score'));
    if (!form.get('score') || !Number.isFinite(score) || score < 0 || score > Number(maxScore)) {
      setError('Điểm phải nằm trong khoảng từ 0 đến ' + maxScore);
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { data } = await api.put('/submissions/' + row.id + '/grade', { score, feedback: form.get('feedback') });
      onSaved(data.data);
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }
  return <Modal title="Chấm điểm" onClose={() => { if (!busy) onClose(); }}>
    <form className="grid gap-3" onSubmit={save}>
      <label>Điểm (0–{maxScore})<input className="field" type="number" min="0" max={maxScore}
        step="any" name="score" defaultValue={row.score ?? ''} required /></label>
      <label>Phản hồi<textarea className="field" name="feedback" defaultValue={row.feedback ?? ''} /></label>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <Button type="submit" disabled={busy}>Lưu điểm</Button>
    </form>
  </Modal>;
}
