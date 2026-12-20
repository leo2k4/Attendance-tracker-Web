export default function Settings({ theme, setTheme }) {
  return <section className="mx-auto max-w-2xl space-y-5">
    <h1 className="text-2xl font-semibold">Cài đặt</h1>
    <fieldset className="space-y-3 rounded-card border bg-surface p-5">
      <legend className="px-2 font-semibold">Giao diện</legend>
      {Object.entries({ light: 'Sáng', dark: 'Tối', system: 'Theo thiết bị' }).map(([key, label]) =>
        <label key={key} className="flex min-h-11 items-center gap-3">
          <input type="radio" name="theme" checked={theme === key} onChange={() => setTheme(key)} />
          {label}
        </label>)}
    </fieldset>
  </section>;
}
