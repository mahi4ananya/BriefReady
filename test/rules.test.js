const test = require('node:test');
const assert = require('node:assert');
const { review } = require('../rules');
const get = (text, key) => review(text).find(p => p.key === key);

test('bakery example', () => {
  const t = 'Hi! Can you build a modern website for my bakery quickly? People should be able to see the menu.';
  assert.equal(get(t, 'deliverable').status, 'Confirmed');
  assert.equal(get(t, 'features').status, 'Confirmed');
  assert.equal(get(t, 'style').status, 'Unclear');
  assert.equal(get(t, 'deadline').status, 'Unclear');
  assert.equal(get(t, 'pages').status, 'Missing');
});
test('negated login is not required', () => {
  assert.equal(get('No login needed.', 'login').value, 'Not required');
});
test('contradicting page counts are unclear', () => {
  const p = get('A one page site with separate About and Contact pages.', 'pages');
  assert.equal(p.status, 'Unclear');
  assert.equal(p.sources.length, 2);
});
test('hedged mention is unclear', () => {
  assert.equal(get('Maybe add a login later.', 'login').status, 'Unclear');
});
test('every phrase exists in the original', () => {
  const t = "We don't need payments. I will send the photos by Friday. Keep it simple.";
  for (const p of review(t)) for (const s of p.sources) assert.equal(t.slice(s.start, s.end), s.phrase);
});
