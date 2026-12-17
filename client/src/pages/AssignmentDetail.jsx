import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import { api, errorMessage } from '../services/api.js';
import UploadSubmission from '../components/UploadSubmission.jsx';
import GradeModal from '../components/GradeModal.jsx';
import Button from '../components/Button.jsx';
import { formatDeadline, statusLabels } from '../components/ClassAssignments.jsx';
import FilePreviewModal from '../components/FilePreviewModal.jsx';

class AssignmentErrorBoundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() { return this.state.error ? <p role="alert" className="text-red-700">Không thể hiển thị bài tập. Vui lòng tải lại trang.</p> : this.props.children; }
}

export default function AssignmentDetail() {
  const { id } = useParams();
  return <AssignmentErrorBoundary><AssignmentView key={id} id={id} /></AssignmentErrorBoundary>;
}

function AssignmentView({ id }) {
  const { user } = useAuth();
  const teacher = user.role === 'teacher';
  const [item, setItem] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [error, setError] = useState('');
  const [grading, setGrading] = useState(null);
  const [preview, setPreview] = useState(null);
  const path = '/assignments/' + id;

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    Promise.all([api.get(path, options), api.get(path + (teacher ? '/submissions' : '/my-submission'), options)])
      .then(([assignment, result]) => {
        setItem(assignment.data.data);
        setSubmissions(teacher ? result.data.data : result.data.data ? [result.data.data] : []);
      }).catch((err) => { if (!controller.signal.aborted) setError(errorMessage(err)); });
    return () => controller.abort();
  }, [path, teacher]);

  async function download(row) {
    try {
      const { data } = await api.get(row.url ?? path + '/submissions/' + row.id + '/file', { responseType: 'blob' });
      const url = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.download = row.fileName;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) { setError(errorMessage(err)); }
  }

  return <section className="space-y-4">
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {!item && !error && <p role="status">Đang tải bài tập…</p>}
    {item && <>
      <Link className="text-primary" to={(teacher ? '/teacher' : '/student') + '/classes/' + item.classId + '?tab=assignments'}>← Bài tập của lớp</Link>
      <h1 className="text-2xl font-semibold">{item.title}</h1>
      <p>Hạn nộp {formatDeadline(item.deadline)} · Điểm tối đa {item.maxScore}</p>
      <p className="whitespace-pre-wrap break-words">{item.description}</p>
      {item.attachment_url && <div className="flex flex-wrap gap-3">
        <button type="button" className="text-primary underline" onClick={() =>
          download({ url: item.attachment_url, fileName: item.attachment_name })}>Tải xuống · {item.attachment_name}</button>
        <button type="button" className="text-primary underline" onClick={() => setPreview({
          url: item.attachment_url, fileName: item.attachment_name, publicPreviewUrl: item.publicPreviewUrl,
          privatePreview: item.privatePreview,
        })}>Xem trước</button>
      </div>}
      <h2 className="font-semibold">{teacher ? 'Danh sách bài nộp' : 'Bài nộp của bạn'}</h2>
      {submissions.length === 0 && (teacher ? <p>Chưa có bài nộp.</p> : <>
        <p>Chưa nộp</p><UploadSubmission path={path} onSubmitted={(row) => setSubmissions([row])} />
      </>)}
      <ul className="space-y-2">{submissions.map((entry) => {
        const row = Object.hasOwn(entry, 'submission') ? entry.submission : entry;
        return <li key={entry.studentCode ?? entry.id} className="rounded-card border bg-white p-4">
        {entry.studentCode && <p className="font-medium">{entry.studentCode} · {entry.fullName}</p>}
        {entry.student && <p className="font-medium">{entry.student.fullName} · {entry.student.email}</p>}
        {row ? <>
        <p>{statusLabels[row.isLate ? 'late' : 'submitted']} · {formatDeadline(row.submittedAt ?? row.submitted_at)}</p>
        <button className="break-all text-primary underline" onClick={() => download(row)}>Tải xuống · {row.fileName}</button>
        {teacher && <button type="button" className="ml-3 text-primary underline" onClick={() => setPreview(row)}>Xem trước</button>}
        {teacher && <div className="mt-3 space-y-2">
          <p>{row.gradedAt ? `Điểm ${row.score}/${item.maxScore} · ${formatDeadline(row.gradedAt)}` : 'Chưa chấm'}</p>
          {row.feedback && <p className="whitespace-pre-wrap break-words">{row.feedback}</p>}
          <Button onClick={() => setGrading(row)}>{row.gradedAt ? 'Sửa điểm' : 'Chấm điểm'}</Button>
        </div>}
        </> : <p>{statusLabels.pending}</p>}
      </li>;
      })}</ul>
    </>}
    {preview && <FilePreviewModal name={preview.fileName} path={preview.url ?? path + '/submissions/' + preview.id + '/file'}
      publicUrl={preview.publicPreviewUrl} privatePreview={preview.privatePreview} onDownload={() => download(preview)} onClose={() => setPreview(null)} />}
    {grading && <GradeModal row={grading} maxScore={item.maxScore} onClose={() => setGrading(null)}
      onSaved={(grade) => {
        setSubmissions((current) => current.map((row) => {
          if (row.submission?.id === grade.id) return { ...row, submission: { ...row.submission, ...grade } };
          return row.id === grade.id ? { ...row, ...grade } : row;
        }));
        setGrading(null);
      }} />}
  </section>;
}
