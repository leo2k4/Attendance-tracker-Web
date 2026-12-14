import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, errorMessage } from '../services/api.js';

const labels = { graded: 'Đã chấm', pending: 'Chờ chấm', not_submitted: 'Chưa nộp' };

export default function MyGrades() {
  const { id } = useParams();
  return <Grades key={id} id={id} />;
}

function Grades({ id }) {
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    api.get('/classes/' + id + '/grades', { signal: controller.signal })
      .then(({ data }) => setResult(data.data))
      .catch((err) => { if (!controller.signal.aborted) setError(errorMessage(err)); });
    return () => controller.abort();
  }, [id]);
  return <section className="space-y-4">
    <Link className="text-primary" to={'/student/classes/' + id}>← Bài tập của lớp</Link>
    <h1 className="text-2xl font-semibold">Bảng điểm{result && ' · ' + result.name}</h1>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {!result && !error && <p role="status">Đang tải bảng điểm…</p>}
    {result?.assignments.length === 0 && <p>Lớp chưa có bài tập.</p>}
    {!!result?.assignments.length && <div className="overflow-x-auto rounded-card border bg-white">
      <table className="mobile-cards w-full text-left text-sm">
        <thead><tr>{['Bài tập', 'Điểm', 'Phản hồi', 'Trạng thái'].map((label) =>
          <th key={label} scope="col" className="whitespace-nowrap p-3">{label}</th>)}</tr></thead>
        <tbody>{result.assignments.map((row) => <tr key={row.id} className="border-t">
          <td data-label="Bài tập" className="p-3"><Link className="text-primary" to={'/assignments/' + row.id}>{row.title}</Link></td>
          <td data-label="Điểm" className="whitespace-nowrap p-3">{row.score == null ? '—' : row.score + '/' + row.maxScore}</td>
          <td data-label="Phản hồi" className="min-w-36 whitespace-pre-wrap break-words p-3">{row.feedback || '—'}</td>
          <td data-label="Trạng thái" className="whitespace-nowrap p-3">{labels[row.status]}</td>
        </tr>)}</tbody>
      </table>
    </div>}
  </section>;
}
