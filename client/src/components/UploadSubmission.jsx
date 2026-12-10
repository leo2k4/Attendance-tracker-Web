import { useState } from 'react';
import Button from './Button.jsx';
import { api, errorMessage } from '../services/api.js';

export default function UploadSubmission({ path, onSubmitted }) {
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    if (!file || progress !== null) return;
    setProgress(0);
    setError('');
    const form = new FormData();
    form.append('file', file);
    try {
      const { data } = await api.post(path + '/submit', form, {
        onUploadProgress: ({ progress: fraction }) => {
          if (fraction !== undefined) setProgress(Math.round(fraction * 100));
        },
      });
      onSubmitted(data.data);
    } catch (err) {
      setError(errorMessage(err));
    } finally { setProgress(null); }
  }

  return <form onSubmit={submit} className="space-y-3">
    <label className="block rounded-card border border-dashed p-4"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => { event.preventDefault(); if (progress === null) setFile(event.dataTransfer.files[0] ?? null); }}>
      Kéo thả hoặc chọn tệp (tối đa 10 MB)
      <input type="file" className="mt-2 block max-w-full" disabled={progress !== null}
        onChange={(event) => setFile(event.target.files[0] ?? null)} />
    </label>
    {file && <p className="break-all">{file.name}</p>}
    {progress !== null && <progress aria-label="Tiến trình tải lên" value={progress} max={100} />}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <Button type="submit" disabled={!file || progress !== null}>Nộp bài</Button>
  </form>;
}
