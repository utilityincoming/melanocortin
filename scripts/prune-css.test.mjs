import assert from 'node:assert/strict';
import { test } from 'node:test';
import { names, prefixes, prune, usable } from '../src/integrations/prune-css.mjs';

const has = (...known) => (name) => known.includes(name);

test('drops a rule only when every selector needs an unknown name', () => {
  assert.equal(prune('.a{x:y}.b{x:y}.a,.b{x:y}p{x:y}#c{x:y}', has('a')), '.a{x:y}.a,.b{x:y}p{x:y}');
  assert.equal(usable('.a .b', has('a')), false);
  assert.equal(usable('.a[data-astro-cid-x1]', has('a')), false);
  assert.equal(usable('.a[data-astro-cid-x1]', has('a', 'data-astro-cid-x1')), true);
});

test('reads :is() and :where() as alternatives and ignores :not() and :has()', () => {
  assert.equal(usable(':is(.a,.b) p', has('b')), true);
  assert.equal(usable(':where(.a>:not(:last-child))', has()), false);
  assert.equal(usable('p:not(.a):has(.b)', has()), true);
  assert.equal(usable(':is(:where(.group):hover .x)', has('group')), false);
});

test('matches escaped utility names', () => {
  const page = names('<p class="sm:text-lg [&>table]:text-sm w-1/2 text-[var(--a,b)] 2xl">');
  const known = (name) => page.has(name);
  for (const s of ['.sm\\:text-lg', '.\\[\\&\\>table\\]\\:text-sm>table', '.w-1\\/2', '.text-\\[var\\(--a\\,b\\)\\]', '.\\32 xl']) assert.equal(usable(s, known), true, s);
  assert.equal(usable('.md\\:text-lg', known), false);
});

test('does not read attribute values as class names', () => {
  assert.equal(usable('a[href$=".pdf"]', has()), true);
  assert.equal(usable('[id^="x#y"] p', has()), true);
});

test('keeps layer order, definitions and keyframes; drops empty conditions', () => {
  assert.equal(
    prune('@layer a,b;@layer b{.x{y:z}}@media print{.x{y:z}}@property --p{syntax:"*";inherits:false}@keyframes k{to{y:z}}', has()),
    '@layer a,b;@layer b{}@property --p{syntax:"*";inherits:false}@keyframes k{to{y:z}}',
  );
});

test('finds prefixes that scripts complete', () => {
  assert.deepEqual(prefixes('a.className=`tier-${n}`;b("dot-"+n)'), ['tier-', 'dot-']);
});
