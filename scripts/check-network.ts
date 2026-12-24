// Checks the stops and routes the map draws. Run with: npm run check
// Exits 1 if anything fails, so a deploy can stop on it.

import { readFileSync } from 'node:fs';
import type { Feature, MultiPolygon, Polygon, Position } from 'geojson';
import COORDS, { coordOf } from '../src/coords';
import type { Coord, Stop, Zone } from '../src/types';
import CENTRAL from '../src/zones/central';
import GREAT_LAKES from '../src/zones/great-lakes';
import INTERCONTINENTAL from '../src/zones/intercontinental';
import NORTH_EAST from '../src/zones/north-east';
import SOUTH_EAST from '../src/zones/south-east';
import WEST from '../src/zones/west';

const ZONES: Record<string, Zone> = {
	central: CENTRAL,
	'great-lakes': GREAT_LAKES,
	intercontinental: INTERCONTINENTAL,
	'north-east': NORTH_EAST,
	'south-east': SOUTH_EAST,
	west: WEST,
};

const SAME_PLACE_KM = 1;
/** The same name this close together is one city entered twice. */
const SAME_NAME_KM = 25;
const PARALLEL_RATIO = 1.1;

const failures: string[] = [];

const label = (s: Stop) => `${s.city}, ${s.state}, ${s.country}`;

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

// Every stop in the coordinate tables, routed or not.
const stops: { stop: Stop; at: Coord }[] = [];
for (const [country, states] of Object.entries(COORDS)) {
	for (const [state, cities] of Object.entries(states)) {
		for (const [city, at] of Object.entries(cities)) {
			if (city !== '_CENTER') stops.push({ stop: { city, state, country }, at });
		}
	}
}

for (let i = 0; i < stops.length; i++) {
	for (let j = i + 1; j < stops.length; j++) {
		const [a, b] = [stops[i], stops[j]];
		const km = distance(a.at, b.at);
		const sameName =
			a.stop.city === b.stop.city && a.stop.country === b.stop.country;
		if (km < SAME_PLACE_KM || (sameName && km < SAME_NAME_KM)) {
			failures.push(`same place twice: ${label(a.stop)} and ${label(b.stop)}`);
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
/** Names the boundary files use that the map does not. */
const BOUNDARY_NAMES: Record<string, string> = {
	DistritoFederal: 'Mexico City',
	México: 'State of Mexico',
};
/** Boundary files drop spaces and some accents. */
const plain = (name: string) =>
	name
		.normalize('NFD')
		.replace(/[^A-Za-z]/g, '')
		.toLowerCase();

for (const country of ['Canada', 'Mexico', 'USA']) {
	const file = `../public/data/${country.toLowerCase()}-state-bounds_1.json`;
	const { features }: {
		features: Feature<Polygon | MultiPolygon, { NAME_1: string }>[];
	} = JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));

	for (const { stop, at } of stops.filter((s) => s.stop.country === country)) {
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
		const { NAME_1 } = home.properties;
		if (plain(BOUNDARY_NAMES[NAME_1] ?? NAME_1) !== plain(stop.state)) {
			failures.push(`wrong state: ${label(stop)} is in ${NAME_1}`);
		}
	}
}

// Routes.
const segments = new Map<string, { a: string; b: string; km: number }>();
for (const [zone, routes] of Object.entries(ZONES)) {
	for (const route of routes) {
		if (route.length < 2) failures.push(`route with one stop: ${zone}`);
		for (const stop of route) {
			if (!coordOf(stop)) {
				failures.push(`no coordinates: ${label(stop)} (${zone})`);
			}
		}
		for (let i = 1; i < route.length; i++) {
			const from = coordOf(route[i - 1]);
			const to = coordOf(route[i]);
			if (!from || !to) continue;
			const [a, b] = [label(route[i - 1]), label(route[i])];
			segments.set([a, b].sort().join(' | '), {
				a,
				b,
				km: distance(from, to),
			});
		}
	}
}

const neighbours = new Map<string, { to: string; km: number }[]>();
for (const { a, b, km } of segments.values()) {
	for (const [from, to] of [
		[a, b],
		[b, a],
	]) {
		neighbours.set(from, [...(neighbours.get(from) ?? []), { to, km }]);
	}
}

/** Shortest distances from one stop, leaving out its own segment to `skip`. */
const reach = (start: string, skip?: string): Map<string, number> => {
	const best = new Map([[start, 0]]);
	const done = new Set<string>();
	for (;;) {
		const next = [...best]
			.filter(([stop]) => !done.has(stop))
			.reduce<[string, number] | null>(
				(nearest, entry) =>
					!nearest || entry[1] < nearest[1] ? entry : nearest,
				null
			);
		if (!next) return best;
		const [stop, soFar] = next;
		done.add(stop);
		for (const { to, km } of neighbours.get(stop) ?? []) {
			if (stop === start && to === skip) continue;
			if (soFar + km < (best.get(to) ?? Infinity)) best.set(to, soFar + km);
		}
	}
};

const reached = reach([...neighbours.keys()][0]);
const cutOff = [...neighbours.keys()].filter((stop) => !reached.has(stop));
if (cutOff.length) failures.push(`not connected: ${cutOff.join('; ')}`);

const parallel = [...segments.values()].filter(
	({ a, b, km }) => (reach(a, b).get(b) ?? Infinity) <= km * PARALLEL_RATIO
);

const total = [...segments.values()].reduce((sum, { km }) => sum + km, 0);
console.log(
	`${neighbours.size} stops, ${segments.size} segments, ${Math.round(total)} km`
);
if (parallel.length) {
	console.log(`\n${parallel.length} segments repeat another path:`);
	for (const { a, b } of parallel) console.log(`  ${a} to ${b}`);
}
if (failures.length) {
	console.error(`\n${failures.length} failed:`);
	for (const failure of failures) console.error(`  ${failure}`);
	process.exitCode = 1;
}
