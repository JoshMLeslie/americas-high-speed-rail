// What can be worked out from the stop and line tables, so it is stored once.

import { LINES } from './data/lines';
import { STOPS, type StopId } from './data/stops';
import { ZONE_EXCEPTIONS, ZONES, type ZoneId } from './data/zones';
import type { Coord, Line, Stop } from './types';

export const stopOf = (id: StopId): Stop => STOPS[id];

export const coordOf = ({ lat, lng }: Stop): Coord => [lat, lng];

/** ISO 3166-1 alpha-2, which every ISO 3166-2 code starts with. */
export const countryOf = ({ subdivision }: Stop): string =>
	subdivision.slice(0, 2);

const ZONE_IDS = Object.keys(ZONES) as ZoneId[];

/** A stop's home zone. Alaska, Hawaii, and other countries have none. */
export const zoneOf = (id: StopId): ZoneId | null => {
	const [country, state] = stopOf(id).subdivision.split('-');
	if (country !== 'US') return null;
	return (
		ZONE_EXCEPTIONS[id] ??
		ZONE_IDS.find((zone) =>
			(ZONES[zone].states as readonly string[]).includes(state)
		) ??
		null
	);
};

/** The zones a line's two ends are in. A join has two, or one and a border. */
export const zonesOf = ({ stops }: Line): ZoneId[] => {
	const ends = [zoneOf(stops[0]), zoneOf(stops[stops.length - 1])];
	return ZONE_IDS.filter((zone) => ends.includes(zone));
};

/** Each pair of neighbouring stops on a line. */
export const segmentsOf = ({
	stops,
}: Pick<Line, 'stops'>): [StopId, StopId][] =>
	stops.slice(1).map((stop, i) => [stops[i], stop]);

/** Great-circle distance, on the same sphere Leaflet uses. */
export const kmBetween = (a: Stop, b: Stop): number => {
	const rad = Math.PI / 180;
	const h =
		Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
		Math.cos(a.lat * rad) *
			Math.cos(b.lat * rad) *
			Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
	return 2 * 6371 * Math.asin(Math.sqrt(h));
};

export interface NetworkSegment {
	/** The two stop ids in order, so a shared segment has one key. */
	key: string;
	a: StopId;
	b: StopId;
}
export const segmentKey = (a: StopId, b: StopId): string =>
	[a, b].sort().join(' ');

/** Every stretch of track once, however many lines use it. */
export const NETWORK_SEGMENTS: NetworkSegment[] = [
	...new Map(
		LINES.flatMap(segmentsOf).map(([a, b]) => {
			const key = segmentKey(a, b);
			return [key, { key, a, b }];
		})
	).values(),
];

/** The subdivisions of a country that have a line, in order. */
export const subdivisionsWithLines = (country: string): string[] => {
	const found = new Set<string>();
	for (const { stops } of LINES) {
		for (const id of stops) {
			const stop = stopOf(id);
			if (countryOf(stop) === country) found.add(stop.subdivision);
		}
	}
	return [...found].sort();
};
