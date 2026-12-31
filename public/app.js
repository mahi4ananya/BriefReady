const $ = id => document.getElementById(id);
let points = [];
// Text is only ever added as text nodes, so pasted HTML cannot run.
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
const confirmed = p => p.status === 'Confirmed' && p.value.trim() !== '';

function highlight(text) {
  const spans = points.flatMap(p => p.sources.map(s => ({ ...s, status: p.status })))
    .sort((a, b) => a.start - b.start || b.end - a.end);
  const out = [];
  let at = 0;
  for (const s of spans) {
    if (s.start < at) continue;
    out.push(text.slice(at, s.start), el('mark', { className: s.status, title: s.status }, s.phrase));
    at = s.end;
  }
  $('marked').replaceChildren(...out, text.slice(at));
}

// Updates the check and questions without rebuilding the brief, so typing keeps focus.
function refresh() {
  const open = points.filter(p => p.blocks && !confirmed(p));
  $('ready').textContent = open.length ? `Not ready to start: ${open.length} open` : 'Ready to start';
  $('ready').className = open.length ? 'Missing' : 'Confirmed';
  $('questions').replaceChildren(...points.filter(p => !confirmed(p)).map(p => {
    const input = el('input', { value: p.question, id: `q-${p.key}`, ariaLabel: `Question about ${p.label}` });
    input.oninput = () => { p.question = input.value; };
    return el('li', {}, input);
  }));
}

function render() {
  $('points').replaceChildren(...points.map(p => {
    const select = el('select', { ariaLabel: `${p.label} label` },
      ...['Confirmed', 'Unclear', 'Missing'].map(s => el('option', { textContent: s })));
    select.value = select.className = p.status;
    const input = el('input', { value: p.value, placeholder: 'To be confirmed', ariaLabel: p.label });
    select.onchange = () => { p.status = select.className = select.value; highlight($('text').value); refresh(); };
    input.oninput = () => { p.value = input.value; refresh(); };
    const quote = p.sources.map(s => `“${s.phrase}”`).join(' and ');
    const name = p.blocks ? el('a', { href: `#q-${p.key}`, textContent: p.label }) : el('span', {}, p.label);
    return el('div', { className: 'point' }, name, select, input, el('small', {}, quote && `From the request: ${quote}`));
  }));
  refresh();
}

function editing(on) {
  $('text').hidden = !on;
  $('marked').hidden = on;
  $('go').textContent = on ? 'Review request' : 'Edit request';
}

$('go').onclick = async () => {
  $('copied').textContent = $('error').textContent = '';
  if ($('text').hidden) { $('result').hidden = true; return editing(true); }
  try {
    const res = await fetch('/api/review', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: $('text').value }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    points = data.points;
    highlight($('text').value);
    render();
    editing(false);
    $('result').hidden = false;
  } catch (e) {
    $('error').textContent = e.message || 'Could not review. Check that the server is running.';
  }
};

async function copy(text) {
  try { await navigator.clipboard.writeText(text); $('copied').textContent = 'Copied'; }
  catch { $('copied').textContent = 'Copy failed. Select the text and copy it manually.'; }
}
$('copyQ').onclick = () => copy(points.filter(p => !confirmed(p)).map((p, i) => `${i + 1}. ${p.question}`).join('\n'));
$('copyB').onclick = () => copy(['Draft brief', ...points.map(p => `${p.label}: ${confirmed(p) ? p.value : 'To be confirmed'}`)].join('\n'));
