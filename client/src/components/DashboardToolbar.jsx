import Button from './Button.jsx';

export function matchesClass(item, query) {
  return [item.name, item.subject, item.faculty, item.classCode, item.teacher?.fullName]
    .some((value) => value?.toLocaleLowerCase('vi').includes(query.trim().toLocaleLowerCase('vi')));
}

export default function DashboardToolbar({ query, onSearch, action, onAction, disabled }) {
  return <header className="mb-6 flex flex-wrap items-end gap-3 rounded-card border bg-surface p-4">
    <label className="min-w-0 flex-1 text-sm font-medium">Tìm kiếm lớp
      <input className="field" type="search" placeholder="Tên lớp, môn học hoặc mã lớp"
        value={query} onChange={(event) => onSearch(event.target.value)} />
    </label>
    <Button disabled={disabled} onClick={onAction}>{action}</Button>
  </header>;
}
