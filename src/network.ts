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

/** Lines that show with a zone, or with none of them. */
export const linesIn = (zone: ZoneId | null): Line[] =>
	LINES.filter((line) =>
		zone ? zonesOf(line).includes(zone) : !zonesOf(line).length
	);

/** Each pair of neighbouring stops on a line. */
export const segmentsOf = ({ stops }: Line): [StopId, StopId][] =>
	stops.slice(1).map((stop, i) => [stops[i], stop]);

/** Lines that call anywhere in a state, province, or other subdivision. */
export const linesThrough = (subdivision: string): Line[] =>
	LINES.filter(({ stops }) =>
		stops.some((id) => stopOf(id).subdivision === subdivision)
	);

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
