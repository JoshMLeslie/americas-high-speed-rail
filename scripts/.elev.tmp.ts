import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { LINES } from '../src/data/lines';
import { countryOf, kmBetween, segmentsOf, stopOf } from '../src/network';
const out = process.argv[2]; const data: Record<string, number[]> = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : {};
const STEP = 5; const todo = new Map<string, [number, number][]>();
for (const line of LINES) for (const [a, b] of segmentsOf(line)) { const [p, q] = [stopOf(a), stopOf(b)]; if (![p, q].every((s) => ['US', 'CA'].includes(countryOf(s)))) continue; const key = [a, b].sort().join(' '); if (data[key] || todo.has(key)) continue; const [f, t] = [a, b].sort().map((x) => stopOf(x as typeof a)); const n = Math.max(1, Math.round(kmBetween(f, t) / STEP)); todo.set(key, Array.from({ length: n + 1 }, (_, i) => [f.lat + ((t.lat - f.lat) * i) / n, f.lng + ((t.lng - f.lng) * i) / n])); }
const points = [...todo].flatMap(([key, ps]) => ps.map((p, i) => ({ key, i, p }))); console.log(todo.size, 'segments', points.length, 'points', Math.ceil(points.length / 100), 'requests');
const got: Record<string, number[]> = {};
for (let at = 0; at < points.length; at += 100) { const part = points.slice(at, at + 100); for (let tries = 0; ; tries++) { const r = await fetch('https://api.opentopodata.org/v1/mapzen', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ locations: part.map(({ p }) => p.map((x) => x.toFixed(5)).join(',')).join('|') }) }); if (r.ok) { const { results } = (await r.json()) as { results: { elevation: number | null }[] }; part.forEach(({ key, i }, k) => ((got[key] ??= [])[i] = Math.max(0, results[k].elevation ?? 0))); break; } if (tries > 4) throw new Error(String(r.status)); await new Promise((d) => setTimeout(d, 3000 * (tries + 1))); } await new Promise((d) => setTimeout(d, 1150)); }
Object.assign(data, got); writeFileSync(out, JSON.stringify(data)); console.log('done', Object.keys(data).length);
