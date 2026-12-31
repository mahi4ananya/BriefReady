const MAX = 5000;
const NEGATION = /\b(no|not|without|don'?t (need|want)|do not (need|want))\b[^.!?;,\n]{0,20}$/i;
const HEDGE = /\b(maybe|might|perhaps|possibly|if possible|not sure|or so)\b/i;
const PAGE = '(?:home|about|contact|menu|gallery|pricing|services|product|blog)';

// Order of this list is the priority order of client questions.
const CHECKS = [
  { key: 'deliverable', label: 'Deliverable', q: 'What exactly should we build?',
    yes: [/\b(web ?site|landing page|portfolio|web ?app|online store)( for (my|our|an?) \w+( (shop|store|business|club|studio))?)?/gi] },
  { key: 'deadline', label: 'Deadline', blocks: true, q: 'What date must it be live?',
    yes: [/\b(by|before|on) (\d{1,2}(st|nd|rd|th)? (of )?)?(jan|feb|mar|apr|may|june?|july?|aug|sep|oct|nov|dec)[a-z]*( \d{1,2}(st|nd|rd|th)?)?\b/gi,
      /\b(by|before|on) (next )?(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi,
      /\b(in|within) (\d+|one|two|three|four|five|six) (days?|weeks?|months?)\b/gi],
    vague: [/\b(quickly|asap|soon|urgent(ly)?|next (week|month))\b/gi] },
  { key: 'pages', label: 'Pages', blocks: true, q: 'Which pages do you need?',
    yes: [/\b(one|two|three|four|five|six|single|\d+)[- ]pages?\b/gi,
      new RegExp(`\\b(separate )?${PAGE}((, | and |, and )${PAGE})* pages?\\b`, 'gi')] },
  { key: 'features', label: 'Features', blocks: true, q: 'What should visitors be able to do?',
    yes: [/\b(visitors|people|users|customers) (should|can|must|need to)( be able to)? [^.!?;\n]+/gi],
    vague: [/\b(booking|contact form|chat|search|gallery)\b/gi] },
  { key: 'content', label: 'Content owner', blocks: true, q: 'Who will provide the text and photos, and when?',
    yes: [/\b(i|we)('ll| will) (provide|send|share|write|supply) [^.!?;\n]*?(text|photos|images|content|logo)\b/gi],
    vague: [/\b(text|photos|images|pictures|content|logo)\b/gi] },
  { key: 'done', label: 'Definition of done', blocks: true, q: 'What needs to work for you to call it finished?',
    yes: [/\b(done|finished|complete) (when|once|if) [^.!?\n]+/gi] },
  { key: 'style', label: 'Design style', q: 'Can you share two or three sites you like?',
    yes: [/\b(like|similar to) https?:\/\/\S+[\w/]/gi],
    vague: [/\b(modern|simple|clean|attractive|professional|nice|beautiful|cool)\b/gi] },
  { key: 'audience', label: 'Audience', q: 'Who is the website for?',
    yes: [/\b(aimed at|audience is|meant for) [^.!?;,\n]+/gi] },
  { key: 'action', label: 'Main visitor action', q: 'What is the one thing a visitor should do?',
    yes: [/\bmain (goal|action|purpose) is [^.!?\n]+/gi] },
  { key: 'mobile', label: 'Mobile needs', q: 'Does it need to work well on phones?', bool: true,
    yes: [/\b(mobile([- ]friendly)?|phones?|responsive)\b/gi] },
  { key: 'login', label: 'Login', q: 'Do users need to log in?', bool: true,
    yes: [/\b(log ?in|sign ?in|sign ?up|user accounts?)\b/gi] },
  { key: 'data', label: 'Data storage', q: 'What information, if any, must be saved?', bool: true,
    yes: [/\b(database|(store|save)s? [^.!?;,\n]*?(data|details|orders|records))\b/gi] },
  { key: 'payments', label: 'Payments', q: 'Do you need to take payments online?', bool: true,
    yes: [/\b(online )?payments?\b|\bpay online\b/gi] },
];

function find(text, patterns = []) {
  const hits = patterns.flatMap(p => [...text.matchAll(p)].map(m => ({
    phrase: m[0], start: m.index, end: m.index + m[0].length,
  })));
  for (const h of hits) {
    const before = text.slice(0, h.start);
    const sentence = before.split(/[.!?\n]/).pop() + text.slice(h.start).split(/[.!?\n]/)[0];
    h.negated = NEGATION.test(before);
    h.hedged = HEDGE.test(sentence);
    if (h.negated) {
      h.start = before.search(NEGATION);
      h.phrase = text.slice(h.start, h.end);
    }
  }
  return hits;
}

function review(text) {
  const points = CHECKS.map(c => {
    const yes = find(text, c.yes);
    let status = 'Missing', sources = [], value = '';
    if (yes.length) {
      sources = yes;
      const neg = yes.filter(h => h.negated).length;
      const clash = neg > 0 && neg < yes.length;
      const doubtful = yes.some(h => h.hedged) || clash || (neg && !c.bool);
      status = doubtful ? 'Unclear' : 'Confirmed';
      if (!doubtful) value = neg ? 'Not required' : c.bool ? 'Required' : [...new Set(yes.map(h => h.phrase))].join('; ');
    } else {
      sources = find(text, c.vague);
      if (sources.length) status = 'Unclear';
    }
    // Every quoted phrase must exist at its stated position.
    sources = sources.filter(h => text.slice(h.start, h.end) === h.phrase)
      .map(({ phrase, start, end }) => ({ phrase, start, end }));
    return { key: c.key, label: c.label, question: c.q, blocks: !!c.blocks, status, value, sources };
  });

  const pages = points.find(p => p.key === 'pages');
  const one = pages.sources.some(s => /^(one|single|1)[- ]page$/i.test(s.phrase));
  if (one && pages.sources.length > 1) Object.assign(pages, { status: 'Unclear', value: '' });

  return points.sort((a, b) => b.blocks - a.blocks);
}

module.exports = { review, MAX };
