import { readFileSync } from 'node:fs';
import { createEngine } from '../src/engine.js';
const read = n => JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url), 'utf8'));
export const data = Object.fromEntries(['shops', 'combos', 'regulars', 'upgrades', 'events', 'brand'].map(n => [n, read(n)]));
export const E = createEngine(data);
