import { Link } from 'react-router-dom';
import { formatDeadline } from './ClassAssignments.jsx';

export default function UpcomingAssignments({ classes }) {
  const upcoming = (classes ?? []).flatMap((item) => (item.assignments ?? [])
    .map((assignment) => ({ ...assignment, className: item.name })))
    .sort((a, b) => Date.parse(a.deadline) - Date.parse(b.deadline)).slice(0, 5);
  if (!upcoming.length) return null;
  return <section className="mb-8 space-y-3">
    <h2 className="text-lg font-semibold">Sắp tới</h2>
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {upcoming.map((item) => <li key={item.id} className="min-w-0 rounded-card border bg-surface p-3">
        <Link className="block break-words font-medium text-primary" to={'/assignments/' + item.id}>{item.title}</Link>
        <p className="break-words text-sm text-muted">{item.className} · {formatDeadline(item.deadline)}</p>
      </li>)}
    </ul>
  </section>;
}
