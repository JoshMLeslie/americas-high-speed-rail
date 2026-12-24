// Checks the stops and routes the map draws. Run with: npm run check
// Exits 1 if anything fails, so a deploy can stop on it.

import { readFileSync } from 'node:fs';
import coords from '../assets/js/coords.js';
import CENTRAL from '../assets/js/zones/central.js';
import GREAT_LAKES from '../assets/js/zones/great-lakes.js';
import INTERCONTINENTAL from '../assets/js/zones/intercontinental.js';
import NORTH_EAST from '../assets/js/zones/north-east.js';
import SOUTH_EAST from '../assets/js/zones/south-east.js';
import WEST from '../assets/js/zones/west.js';

/** @typedef {{city: string, state: string, country: string}} Stop */
/** @typedef {[lat: number, lng: number]} Coord */

/** @type {Record<string, Stop[][]>} */
const ZONES = {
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

/** @type {string[]} */
const failures = [];

const label = (/** @type {Stop} */ s) => `${s.city}, ${s.state}, ${s.country}`;

/** @returns {number} great-circle distance in km */
const distance = (/** @type {Coord} */ a, /** @type {Coord} */ b) => {
	const rad = Math.PI / 180;
	const h =
		Math.sin(((b[0] - a[0]) * rad) / 2) ** 2 +
		Math.cos(a[0] * rad) *
			Math.cos(b[0] * rad) *
			Math.sin(((b[1] - a[1]) * rad) / 2) ** 2;
	return 2 * 6371 * Math.asin(Math.sqrt(h));
};

// Every stop in the coordinate tables, routed or not.
/** @type {{stop: Stop, at: Coord}[]} */
const stops = [];
for (const [country, states] of Object.entries(coords)) {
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
/** @param {Coord} at @param {number[][]} ring - [lng, lat] pairs */
const inRing = ([lat, lng], ring) => {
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
const BOUNDARY_NAMES = {
	DistritoFederal: 'Mexico City',
	México: 'State of Mexico',
};
/** @param {string} name - boundary files drop spaces and some accents */
const plain = (name) =>
	name
		.normalize('NFD')
		.replace(/[^A-Za-z]/g, '')
		.toLowerCase();

for (const [country, file] of Object.entries({
	Canada: 'canada',
	Mexico: 'mexico',
	USA: 'usa',
})) {
	const { features } = JSON.parse(
		readFileSync(
			new URL(
				`../assets/js/geojson/${file}-state-bounds_1.json`,
				import.meta.url
			),
			'utf8'
		)
	);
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
/** @type {Map<string, {a: string, b: string, km: number}>} */
const segments = new Map();
for (const [zone, routes] of Object.entries(ZONES)) {
	if (!routes.length) failures.push(`empty zone: ${zone}`);
	for (const route of routes) {
		if (route.length < 2) failures.push(`route with one stop: ${zone}`);
		const found = route.map((s) => {
			const at = coords[s.country]?.[s.state]?.[s.city];
			if (!at) failures.push(`no coordinates: ${label(s)} (${zone})`);
			return at;
		});
		for (let i = 1; i < route.length; i++) {
			if (!found[i - 1] || !found[i]) continue;
			const [a, b] = [label(route[i - 1]), label(route[i])];
			segments.set([a, b].sort().join(' | '), {
				a,
				b,
				km: distance(found[i - 1], found[i]),
			});
		}
	}
}

/** @type {Map<string, {to: string, km: number}[]>} */
const neighbours = new Map();
for (const { a, b, km } of segments.values()) {
	for (const [from, to] of [
		[a, b],
		[b, a],
	]) {
		neighbours.set(from, [...(neighbours.get(from) ?? []), { to, km }]);
	}
}

/**
 * Shortest distances from one stop, leaving out its direct segment to `skip`.
 * @param {string} start @param {string} [skip]
 */
const reach = (start, skip) => {
	const best = new Map([[start, 0]]);
	const done = new Set();
	for (;;) {
		let next;
		for (const [stop, km] of best) {
			if (!done.has(stop) && (!next || km < best.get(next))) next = stop;
		}
		if (!next) return best;
		done.add(next);
		for (const { to, km } of neighbours.get(next) ?? []) {
			if (next === start && to === skip) continue;
			const total = best.get(next) + km;
			if (total < (best.get(to) ?? Infinity)) best.set(to, total);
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
