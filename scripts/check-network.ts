// Checks the stop and line tables. Run with: npm run check
// Exits 1 if anything fails, so a deploy can stop on it.
// A line that names a missing stop is a type error, so tsc catches that one.

import { readFileSync } from 'node:fs';
import type { Feature, MultiPolygon, Polygon, Position } from 'geojson';
import { iso31662 } from 'iso-3166';
import { LINES } from '../src/data/lines';
import { STOPS, type StopId } from '../src/data/stops';
import { ZONES, type ZoneId } from '../src/data/zones';
import {
	coordOf,
	countryOf,
	segmentsOf,
	stopOf,
	zoneOf,
	zonesOf,
} from '../src/network';
import type { Coord, Stop } from '../src/types';

const SAME_PLACE_KM = 1;
/** The same name this close together is one city entered twice. */
const SAME_NAME_KM = 25;
const PARALLEL_RATIO = 1.1;

const failures: string[] = [];

/** @returns great-circle distance in km */
const distance = (a: Coord, b: Coord): number => {
	const rad = Math.PI / 180;
	const h =
		Math.sin(((b[0] - a[0]) * rad) / 2) ** 2 +
		Math.cos(a[0] * rad) *
			Math.cos(b[0] * rad) *
			Math.sin(((b[1] - a[1]) * rad) / 2) ** 2;
	return 2 * 6371 * Math.asin(Math.sqrt(h));
};

const stops = Object.entries<Stop>(STOPS);

const codes = new Set(iso31662.map(({ code }) => code));
for (const [id, { subdivision }] of stops) {
	if (!codes.has(subdivision)) {
		failures.push(`not an ISO 3166-2 code: ${subdivision} (${id})`);
	}
	if (!id.startsWith(`${subdivision.toLowerCase()}-`)) {
		failures.push(`id does not match its subdivision: ${id}, ${subdivision}`);
	}
}

for (const [i, [idA, a]] of stops.entries()) {
	for (const [idB, b] of stops.slice(i + 1)) {
		const km = distance(coordOf(a), coordOf(b));
		const sameName = a.name === b.name && countryOf(a) === countryOf(b);
		if (km < SAME_PLACE_KM || (sameName && km < SAME_NAME_KM)) {
			failures.push(`same place twice: ${idA} and ${idB}`);
		}
	}
}

// A stop inside another state's boundary is filed under the wrong one.
const inRing = ([lat, lng]: Coord, ring: Position[]) => {
	let inside = false;
	for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
		const [xi, yi] = ring[i];
		const [xj, yj] = ring[j];
		if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi)
			inside = !inside;
	}
	return inside;
};
/** Codes for the names the boundary files leave without one. */
const MISSING_CODES: Record<string, string> = {
	Coahuila: 'MX-COA',
	DistritoFederal: 'MX-CMX',
	México: 'MX-MEX',
	Michoacán: 'MX-MIC',
	NuevoLeón: 'MX-NLE',
	Querétaro: 'MX-QUE',
	Québec: 'CA-QC',
	SanLuisPotosí: 'MX-SLP',
	Veracruz: 'MX-VER',
	Yucatán: 'MX-YUC',
};

for (const [country, file] of [
	['CA', 'canada'],
	['MX', 'mexico'],
	['US', 'usa'],
]) {
	const path = `../public/data/${file}-state-bounds_1.json`;
	const { features }: {
		features: Feature<
			Polygon | MultiPolygon,
			{ NAME_1: string; ISO_1: string }
		>[];
	} = JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));

	for (const [id, stop] of stops) {
		if (countryOf(stop) !== country) continue;
		const at = coordOf(stop);
		const home = features.find(({ geometry }) => {
			const polygons =
				geometry.type === 'Polygon'
					? [geometry.coordinates]
					: geometry.coordinates;
			return polygons.some(
				([outer, ...holes]) =>
					inRing(at, outer) && !holes.some((hole) => inRing(at, hole))
			);
		});
		// Coastal stops can fall just outside a simplified shoreline.
		if (!home) continue;
		const { NAME_1, ISO_1 } = home.properties;
		const code = MISSING_CODES[NAME_1] ?? ISO_1;
		if (code !== stop.subdivision) {
			failures.push(`wrong subdivision: ${id} is in ${code}`);
		}
	}
}

// Lines.
const lineIds = new Set<string>();
const segments = new Map<string, { a: StopId; b: StopId; km: number }>();
for (const line of LINES) {
	if (lineIds.has(line.id)) failures.push(`line id used twice: ${line.id}`);
	lineIds.add(line.id);
	if (line.stops.length < 2) failures.push(`line with one stop: ${line.id}`);
	for (const [a, b] of segmentsOf(line)) {
		if (a === b) failures.push(`stop follows itself: ${a} (${line.id})`);
		const km = distance(coordOf(stopOf(a)), coordOf(stopOf(b)));
		segments.set([a, b].sort().join(' '), { a, b, km });
	}
}

const neighbours = new Map<StopId, { to: StopId; km: number }[]>();
for (const { a, b, km } of segments.values()) {
	for (const [from, to] of [
		[a, b],
		[b, a],
	]) {
		neighbours.set(from, [...(neighbours.get(from) ?? []), { to, km }]);
	}
}

/** Shortest distances from one stop, leaving out its own segment to `skip`. */
const reach = (
	start: StopId,
	skip?: StopId,
	within?: ZoneId
): Map<StopId, number> => {
	const best = new Map([[start, 0]]);
	const done = new Set<StopId>();
	for (;;) {
		const next = [...best]
			.filter(([stop]) => !done.has(stop))
			.reduce<[StopId, number] | null>(
				(nearest, entry) =>
					!nearest || entry[1] < nearest[1] ? entry : nearest,
				null
			);
		if (!next) return best;
		const [stop, soFar] = next;
		done.add(stop);
		for (const { to, km } of neighbours.get(stop) ?? []) {
			if (stop === start && to === skip) continue;
			if (within && zoneOf(to) !== within) continue;
			if (soFar + km < (best.get(to) ?? Infinity)) best.set(to, soFar + km);
		}
	}
};

const reached = reach([...neighbours.keys()][0]);
const cutOff = [...neighbours.keys()].filter((stop) => !reached.has(stop));
if (cutOff.length) failures.push(`not connected: ${cutOff.join(', ')}`);

for (const zone of Object.keys(ZONES) as ZoneId[]) {
	const members = [...neighbours.keys()].filter((id) => zoneOf(id) === zone);
	const trunks = LINES.filter(
		(line) => line.trunk && line.stops.every((id) => zoneOf(id) === zone)
	);
	if (trunks.length !== 1) {
		failures.push(`${zone} has ${trunks.length} trunks, not 1`);
		continue;
	}
	const joined = reach(trunks[0].stops[0], undefined, zone);
	const alone = members.filter((id) => !joined.has(id));
	if (alone.length) {
		failures.push(`cut off from the ${zone} trunk: ${alone.join(', ')}`);
	}
}
for (const line of LINES) {
	if (line.trunk && zonesOf(line).length !== 1) {
		failures.push(`trunk that crosses zones: ${line.id}`);
	}
}

// Two lines side by side hide each other's value in the ranking.
for (const { a, b, km } of segments.values()) {
	const detour = reach(a, b).get(b) ?? Infinity;
	if (detour > km * PARALLEL_RATIO) continue;
	failures.push(
		`runs beside another path: ${a} to ${b} (${(detour / km).toFixed(2)} times the length)`
	);
}

const total = [...segments.values()].reduce((sum, { km }) => sum + km, 0);
console.log(
	`${neighbours.size} stops, ${segments.size} segments, ${Math.round(total)} km`
);
if (failures.length) {
	console.error(`\n${failures.length} failed:`);
	for (const failure of failures) console.error(`  ${failure}`);
	process.exitCode = 1;
}
