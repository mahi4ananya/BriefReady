const express = require('express');
const path = require('path');
const { review, MAX } = require('./rules');

const app = express();
app.use(express.json({ limit: '20kb' }));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'home.html')));
app.use(express.static(path.join(__dirname, 'public')));

// Pasted text is processed in memory and never stored or logged.
app.post('/api/review', (req, res) => {
  const text = req.body?.text;
  if (typeof text !== 'string' || !text.trim()) return res.status(400).json({ error: 'Paste a client request first.' });
  if (text.length > MAX) return res.status(400).json({ error: `Keep the request under ${MAX} characters.` });
  res.json({ points: review(text) });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`BriefReady on http://localhost:${port}`));
