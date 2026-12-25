// Checks the stop and line tables. Run with: npm run check
// Exits 1 if anything fails, so a deploy can stop on it.
// A line that names a missing stop is a type error, so tsc catches that one.

import { readFileSync } from 'node:fs';
import type { Feature, MultiPolygon, Polygon } from 'geojson';
import { iso31662 } from 'iso-3166';
import { LINES } from '../src/data/lines';
import { METROS } from '../src/data/metros';
import { PROJECTS } from '../src/data/projects';
import { STOPS, type StopId } from '../src/data/stops';
import { TERRAIN } from '../src/data/terrain';
import { ZONES, type ZoneId } from '../src/data/zones';
import {
	coordOf,
	countryOf,
	kmBetween,
	NETWORK_SEGMENTS,
	segmentKey,
	segmentsOf,
	stopOf,
	zoneOf,
	zonesOf,
} from '../src/network';
import { hasCost } from '../src/ranking/costs';
import { ridersBetween, tripsOn } from '../src/ranking/model';
import type { Stop } from '../src/types';
import { contains } from './geometry';

const SAME_PLACE_KM = 1;
/** The same name this close together is one city entered twice. */
const SAME_NAME_KM = 25;
const PARALLEL_RATIO = 1.1;

const failures: string[] = [];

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
		const km = kmBetween(a, b);
		const sameName = a.name === b.name && countryOf(a) === countryOf(b);
		if (km < SAME_PLACE_KM || (sameName && km < SAME_NAME_KM)) {
			failures.push(`same place twice: ${idA} and ${idB}`);
		}
	}
}

// A stop inside another state's boundary is filed under the wrong one.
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
		const home = features.find(({ geometry }) => contains(geometry, at));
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
		const km = kmBetween(stopOf(a), stopOf(b));
		segments.set(segmentKey(a, b), { a, b, km });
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

// Metros and terrain, which the ranking needs to be complete.
const anchors = new Set<StopId>();
const metroCodes = new Set<string>();
for (const { code, anchor } of METROS) {
	if (anchors.has(anchor)) failures.push(`anchor for two metros: ${anchor}`);
	if (metroCodes.has(code)) failures.push(`metro listed twice: ${code}`);
	if (!neighbours.has(anchor)) failures.push(`no line at anchor: ${anchor}`);
	anchors.add(anchor);
	metroCodes.add(code);
}
const costed = new Set(NETWORK_SEGMENTS.filter(hasCost).map(({ key }) => key));
for (const key of costed) {
	if (!(key in TERRAIN)) {
		failures.push(`no terrain, so run npm run update-terrain: ${key}`);
	}
}
for (const key of Object.keys(TERRAIN)) {
	if (!costed.has(key)) failures.push(`terrain for no segment: ${key}`);
}

// Real projects have to match segments, once each, and say where from.
const onProject = new Set<string>();
for (const project of PROJECTS) {
	const { name, source, asOf } = project;
	for (const [a, b] of segmentsOf(project)) {
		const key = segmentKey(a, b);
		if (!segments.has(key)) failures.push(`${name} has no segment: ${key}`);
		if (onProject.has(key)) failures.push(`on two projects: ${key}`);
		onProject.add(key);
	}
	if (!source.startsWith('https://')) failures.push(`${name} has no source`);
	if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(asOf)) {
		failures.push(`${name} has a bad date: ${asOf}`);
	}
}

// The model has to give the numbers Levy published, from Levy's inputs.
const northeast = tripsOn(
	[
		{ a: 'Boston', b: 'New York', km: 360 },
		{ a: 'New York', b: 'Philadelphia', km: 140 },
		{ a: 'Philadelphia', b: 'Washington', km: 220 },
	],
	[
		{ id: 'Boston', population: 8 },
		{ id: 'New York', population: 22 },
		{ id: 'Philadelphia', population: 7 },
		{ id: 'Washington', population: 10 },
	],
	() => Infinity
);
const added = (value: (trips: (typeof northeast)[number]) => number) =>
	northeast.reduce((sum, trips) => sum + value(trips), 0);
for (const [name, found, published] of [
	['New York to Washington riders', ridersBetween(22, 10, 360), 22.44],
	['Boston to Washington riders', ridersBetween(8, 10, 720), 4.82],
	['Northeast riders', added(({ riders }) => riders), 79.4],
	['Northeast profit', added(({ profit }) => profit) / 1000, 1.7],
] as const) {
	const digits = String(published).split('.')[1].length;
	if (found.toFixed(digits) !== published.toFixed(digits)) {
		failures.push(`${name}: ${found.toFixed(digits)}, not ${published}`);
	}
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
