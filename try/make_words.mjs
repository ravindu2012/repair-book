/* Writes repair_book/core/words.json from the page's own words, for the ERP side. With --check it only compares. */
import { readFileSync, writeFileSync } from 'node:fs';
import { BRANDS, PARTS } from '../repair_book/public/js/repair_book/words.js';
import { readPrompt } from '../repair_book/public/js/repair_book/prompt.js';
const file = new URL('../repair_book/core/words.json', import.meta.url), parts = {};
for (const x of PARTS) for (const name of [x.en, x.was]) if (name) parts[name.toLowerCase()] = { name: x.en, find: x.f || x.en, ...(x.side && { side: 1 }), ...(x.c && { c: 1 }), ...(x.work && { work: 1 }) };
const prompt = Object.fromEntries(['scooter', 'bike'].map((type) => [type, readPrompt({ type, model: '{{BIKE}}' }).replace(/ \(\s*\{\{BIKE\}\}\)/, '{{BIKE}}')]));
const text = JSON.stringify({ parts, prompt, brands: BRANDS }, null, 1) + '\n';
if (process.argv.includes('--check')) { if (readFileSync(file, 'utf8') !== text) { console.error('words.json is older than words.js: node try/make_words.mjs'); process.exit(1); } console.log('words.json fits words.js'); } else { writeFileSync(file, text); console.log(Object.keys(parts).length, 'names'); }
