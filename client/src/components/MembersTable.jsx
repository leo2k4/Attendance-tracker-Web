export default function MembersTable({ members }) {
  if (!members.length) return <p className="text-muted">Lớp chưa có sinh viên.</p>;

  return (
    <div className="overflow-x-auto rounded-card border bg-surface">
      <table className="mobile-cards w-full text-left text-sm">
        <thead className="bg-background">
          <tr>{['MSSV', 'Họ tên', 'Ngày sinh', 'Email', 'Trạng thái'].map((label) => <th key={label} scope="col" className="whitespace-nowrap p-3">{label}</th>)}</tr>
        </thead>
        <tbody>
          {members.map((member) => (
            <tr key={member.id} className="border-t">
              <td data-label="MSSV" className="p-3">{member.studentCode}</td>
              <td data-label="Họ tên" className="p-3">{member.fullName}</td>
              <td data-label="Ngày sinh" className="whitespace-nowrap p-3">{member.dateOfBirth || '—'}</td>
              <td data-label="Email" className="p-3">{member.email}</td>
              <td data-label="Trạng thái" className="p-3">
                <span className={`whitespace-nowrap rounded-full px-3 py-1 ${member.status === 'Đã vào lớp' ? 'bg-accent/15 text-green-800' : 'bg-gray-100 text-gray-700'}`}>
                  {member.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
