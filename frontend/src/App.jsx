import { useEffect, useState } from 'react';

export default function App() {
  const [notes, setNotes] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  async function load() {
    try {
      const res = await fetch('/api/notes');
      if (!res.ok) throw new Error();
      setNotes(await res.json());
      setError('');
    } catch {
      setError('Could not load notes');
    }
  }

  useEffect(() => { load(); }, []);

  async function addNote(e) {
    e.preventDefault();
    if (!text.trim()) return;
    const res = await fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: text }),
    });
    if (res.ok) { setText(''); load(); } else { setError('Could not add note'); }
  }

  async function removeNote(id) {
    await fetch(`/api/notes/${id}`, { method: 'DELETE' });
    load();
  }

  return (
    <main style={{ maxWidth: 480, margin: '2rem auto', fontFamily: 'sans-serif' }}>
      <h1>Notes</h1>
      <form onSubmit={addNote}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={500}
          placeholder="Write a note"
          style={{ width: '70%' }}
        />
        <button type="submit">Add</button>
      </form>
      {error && <p style={{ color: 'crimson' }}>{error}</p>}
      <ul>
        {notes.map((n) => (
          <li key={n.id}>
            {n.body} <button onClick={() => removeNote(n.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </main>
  );
}