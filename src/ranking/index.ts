// Ranks every line by what the network would lose without it. This takes a
// second or two, so the build runs it once and the page gets the results.

import { LINES } from '../data/lines';
import { METROS } from '../data/metros';
import type { StopId } from '../data/stops';
import {
	kmBetween,
	NETWORK_SEGMENTS,
	type NetworkSegment,
	segmentKey,
	segmentsOf,
	stopOf,
} from '../network';
import type { Line } from '../types';
import { type Cost, costOf, ROUTE_FACTOR, routeKm } from './costs';
import {
	neighboursOf,
	pathsFrom,
	type Place,
	type Track,
	type Trips,
	tripsOn,
} from './model';

export interface Return {
	/** Millions of US dollars a year. */
	profit: number;
	cost: Cost;
	/** Yearly profit over cost, from the low and high costs. */
	low: number;
	high: number | null;
}

export interface LineRank {
	/** Millions of trips a year that use any of the line, on the full network. */
	riders: number;
	/** What the full network loses without the line. */
	network: Return | null;
	/** What the line earns if nothing else is built. */
	alone: Return | null;
	/** Share of the network profit from trips longer than the data covers. */
	longTripShare: number;
	/** 1 is the best return, or null when it cannot be priced. */
	place: number | null;
}

/** Tokyo to Hiroshima, the longest trip in Levy's Japanese data. */
const LONGEST_KNOWN_KM = 821;

const places: Place[] = METROS.map(({ anchor, population }) => ({
	id: anchor,
	population: population / 1e6,
}));
const directKm = (a: string, b: string): number =>
	kmBetween(stopOf(a as StopId), stopOf(b as StopId)) * ROUTE_FACTOR;
const trackOf = (segment: NetworkSegment): Track => ({
	a: segment.a,
	b: segment.b,
	km: routeKm(segment),
});
const pairOf = ({ a, b }: Trips) => `${a} ${b}`;
const sum = (values: number[]) => values.reduce((total, each) => total + each, 0);

const returnOf = (profit: number, segments: NetworkSegment[]): Return | null => {
	const cost = costOf(segments);
	return (
		cost && {
			profit,
			cost,
			low: cost.low ? profit / cost.low : 0,
			high: cost.high ? profit / cost.high : null,
		}
	);
};

export const rankLines = (): Record<string, LineRank> => {
	const segments = new Map(NETWORK_SEGMENTS.map((each) => [each.key, each]));
	const keysOf = (line: Line) =>
		segmentsOf(line).map(([a, b]) => segmentKey(a, b));
	const uses = new Map<string, number>();
	for (const key of LINES.flatMap(keysOf)) {
		uses.set(key, (uses.get(key) ?? 0) + 1);
	}

	const everything = tripsOn(NETWORK_SEGMENTS.map(trackOf), places, directKm);

	// Which stretches of track each pair of metros travels over.
	const neighbours = neighboursOf(NETWORK_SEGMENTS.map(trackOf));
	const pathsOf = new Map(
		places.map(({ id }) => [id, pathsFrom(id, neighbours)])
	);
	const travelled = new Map<string, Trips[]>();
	for (const trips of everything) {
		const before = pathsOf.get(trips.a)?.before;
		let stop = trips.b;
		while (before && stop !== trips.a) {
			const previous = before.get(stop);
			if (!previous) break;
			const key = segmentKey(previous as StopId, stop as StopId);
			travelled.set(key, [...(travelled.get(key) ?? []), trips]);
			stop = previous;
		}
	}

	const ranks = LINES.map((line): [string, LineRank] => {
		const keys = keysOf(line);
		const riding = new Set(keys.flatMap((key) => travelled.get(key) ?? []));

		// Track another line also uses would still be there.
		const own = new Set(keys.filter((key) => uses.get(key) === 1));
		const without = new Map(
			tripsOn(
				NETWORK_SEGMENTS.filter(({ key }) => !own.has(key)).map(trackOf),
				places,
				directKm
			).map((trips) => [pairOf(trips), trips.profit])
		);
		const lost = everything.map((trips) => ({
			long: trips.pathKm > LONGEST_KNOWN_KM,
			profit: trips.profit - (without.get(pairOf(trips)) ?? 0),
		}));
		const networkProfit = sum(lost.map(({ profit }) => profit));
		const longProfit = sum(
			lost.filter(({ long }) => long).map(({ profit }) => profit)
		);

		const all = keys.flatMap((key) => segments.get(key) ?? []);
		const alone = tripsOn(
			all.map(trackOf),
			places.filter(({ id }) => line.stops.includes(id as StopId)),
			directKm
		);
		return [
			line.id,
			{
				riders: sum([...riding].map(({ riders }) => riders)),
				network: returnOf(
					networkProfit,
					all.filter(({ key }) => own.has(key))
				),
				alone: returnOf(sum(alone.map(({ profit }) => profit)), all),
				longTripShare: networkProfit > 0 ? longProfit / networkProfit : 0,
				place: null,
			},
		];
	});

	// A line with no track of its own has nothing to price, so no place.
	ranks
		.filter(([, { network }]) => network?.cost.low)
		.sort(([, a], [, b]) => (b.network?.low ?? 0) - (a.network?.low ?? 0))
		.forEach(([, rank], i) => {
			rank.place = i + 1;
		});
	return Object.fromEntries(ranks);
};
