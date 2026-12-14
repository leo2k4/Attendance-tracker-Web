import { useEffect, useState } from 'react';
import { api, errorMessage } from '../services/api.js';

const percent = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 2 });

export default function ClassStats({ classId }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    api.get('/classes/' + classId + '/stats', { signal: controller.signal })
      .then(({ data }) => setStats(data.data))
      .catch((err) => { if (!controller.signal.aborted) setError(errorMessage(err)); });
    return () => controller.abort();
  }, [classId]);

  if (error) return <p role="alert" className="text-red-700">{error}</p>;
  if (!stats) return <p role="status">Đang tải thống kê…</p>;
  return (
    <div className="space-y-4">
      <p>Đã mở {stats.sessions_opened}/{stats.total_sessions} buổi · Tỷ lệ trung bình {percent.format(stats.avg_attendance_rate)}</p>
      {stats.students.length === 0 ? <p>Lớp chưa có sinh viên.</p> : (
        <div className="overflow-x-auto rounded-card border bg-white">
          <table className="mobile-cards w-full text-left text-sm">
            <thead><tr>{['MSSV', 'Họ tên', 'Đã điểm danh', 'Vắng', 'Tỷ lệ'].map((label) =>
              <th key={label} scope="col" className="whitespace-nowrap p-3">{label}</th>)}</tr></thead>
            <tbody>{stats.students.map((student) => {
              const color = student.rate >= 0.8 ? 'bg-green-600' : student.rate >= 0.5 ? 'bg-orange-500' : 'bg-red-600';
              return (
                <tr key={student.id} className="border-t">
                  <td data-label="MSSV" className="p-3">{student.student_code}</td>
                  <td data-label="Họ tên" className="p-3">{student.full_name}</td>
                  <td data-label="Đã điểm danh" className="p-3">{student.attended}</td>
                  <td data-label="Vắng" className="p-3">{student.absent}</td>
                  <td data-label="Tỷ lệ" className="min-w-36 p-3">
                    {percent.format(student.rate)}
                    <div aria-hidden="true" className="mt-1 h-2 overflow-hidden rounded-full bg-gray-200">
                      <div className={'h-full ' + color} style={{ width: student.rate * 100 + '%' }} />
                    </div>
                  </td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
