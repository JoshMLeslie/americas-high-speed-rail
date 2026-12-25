// Measures how hilly each US and Canadian segment is, for src/data/terrain.ts.
// Run with: npm run update-terrain
// Only asks for segments it does not have, and drops ones no longer used.

import { writeFileSync } from 'node:fs';
import { TERRAIN } from '../src/data/terrain';
import { kmBetween, NETWORK_SEGMENTS, stopOf } from '../src/network';
import { hasCost } from '../src/ranking/costs';

const SERVICE = 'https://api.opentopodata.org/v1/mapzen';
/** The service's limits. */
const POINTS_PER_REQUEST = 100;
const PAUSE_MS = 1150;
const SAMPLE_KM = 5;
/** No ground rises this much between samples, so it is a bad reading. */
const IMPOSSIBLE_M = 2500;

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

const elevations = async (points: [number, number][]): Promise<number[]> => {
	const found: number[] = [];
	for (let at = 0; at < points.length; at += POINTS_PER_REQUEST) {
		const response = await fetch(SERVICE, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				locations: points
					.slice(at, at + POINTS_PER_REQUEST)
					.map((point) => point.map((value) => value.toFixed(5)).join(','))
					.join('|'),
			}),
		});
		if (!response.ok) throw new Error(`${response.status} from ${SERVICE}`);
		const { results } = (await response.json()) as {
			results: { elevation: number | null }[];
		};
		// Water has no elevation, or one below sea level.
		found.push(...results.map(({ elevation }) => Math.max(0, elevation ?? 0)));
		await wait(PAUSE_MS);
	}
	return found;
};

/** Replaces single readings that stand impossibly far from both neighbours. */
const withoutSpikes = (heights: number[]): number[] =>
	heights.map((height, i) => {
		const beside = [heights.at(i - 1), heights[i + 1]].filter(
			(each, side) => each !== undefined && (side || i > 0)
		) as number[];
		return beside.every((each) => Math.abs(height - each) > IMPOSSIBLE_M)
			? beside[0]
			: height;
	});

const measured: Record<string, number> = {};
let asked = 0;
for (const { key, a, b } of NETWORK_SEGMENTS.filter(hasCost)) {
	if (key in TERRAIN) {
		measured[key] = TERRAIN[key];
		continue;
	}
	const [from, to] = [stopOf(a), stopOf(b)];
	const steps = Math.max(1, Math.round(kmBetween(from, to) / SAMPLE_KM));
	const heights = withoutSpikes(
		await elevations(
			Array.from({ length: steps + 1 }, (_, i) => [
				from.lat + ((to.lat - from.lat) * i) / steps,
				from.lng + ((to.lng - from.lng) * i) / steps,
			])
		)
	);
	const climb = heights
		.slice(1)
		.reduce((sum, height, i) => sum + Math.abs(height - heights[i]), 0);
	measured[key] = Math.round((climb / (steps * SAMPLE_KM)) * 10) / 10;
	asked++;
}

writeFileSync(
	new URL('../src/data/terrain.ts', import.meta.url),
	`// Made by scripts/update-terrain.ts. Change that, not this.
// Meters of climb and descent per km along the straight line between stops,
// sampled every ${SAMPLE_KM} km. Elevations are the Mapzen terrain tiles, by way of
// opentopodata.org.

export const TERRAIN: Record<string, number> = {
${Object.entries(measured)
	.sort(([a], [b]) => (a < b ? -1 : 1))
	.map(([key, value]) => `\t'${key}': ${value},`)
	.join('\n')}
};
`
);
console.log(`${Object.keys(measured).length} segments, ${asked} new`);
