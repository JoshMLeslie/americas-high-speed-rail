// What can be worked out from the stop and line tables, so it is stored once.

import { LINES } from './data/lines';
import { STOPS, type StopId } from './data/stops';
import type { Coord, Line, Stop } from './types';

export const stopOf = (id: StopId): Stop => STOPS[id];

export const coordOf = ({ lat, lng }: Stop): Coord => [lat, lng];

/** ISO 3166-1 alpha-2, which every ISO 3166-2 code starts with. */
export const countryOf = ({ subdivision }: Stop): string =>
	subdivision.slice(0, 2);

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

/** Every stop in a subdivision, whether or not a line calls there. */
export const stopsIn = (subdivision: string): Stop[] =>
	Object.values<Stop>(STOPS).filter((stop) => stop.subdivision === subdivision);
