// What a stretch of track costs to build. Sources are in docs/plan.md.

import { TERRAIN } from '../data/terrain';
import {
	countryOf,
	kmBetween,
	type NetworkSegment,
	segmentKey,
	segmentsOf,
	stopOf,
} from '../network';
import { LINES } from '../data/lines';

/** Levy's 720 km from Boston to Washington, over 647 in straight lines. */
export const ROUTE_FACTOR = 1.11;
export const routeKm = ({ a, b }: Pick<NetworkSegment, 'a' | 'b'>): number =>
	kmBetween(stopOf(a), stopOf(b)) * ROUTE_FACTOR;

export type CostClass = 'upgraded' | 'flat' | 'mountain';

/** Millions of US dollars per km. */
export const COST_PER_KM: Record<
	CostClass,
	{ low: number; high: number | null }
> = {
	upgraded: { low: 20, high: null },
	flat: { low: 39, high: 135 },
	mountain: { low: 50, high: 245 },
};

const COSTED_COUNTRIES = ['US', 'CA'];
/** Building costs are only sourced for the USA and Canada. */
export const hasCost = ({ a, b }: Pick<NetworkSegment, 'a' | 'b'>): boolean =>
	[a, b].every((id) => COSTED_COUNTRIES.includes(countryOf(stopOf(id))));

/** Known mountain routes score 15 or more, and known flat ones less. */
const MOUNTAIN_CLIMB = 15;
/** Shorter segments have too few samples to judge. */
const LEAST_JUDGED_KM = 50;

/** Mostly valley, then a pass that California's own plan tunnels through. */
const MOUNTAIN_ANYWAY = new Set([
	segmentKey('us-ca-fresno', 'us-ca-san-jose'),
]);
/** Levy prices this line as an upgrade of the existing Northeast Corridor. */
const UPGRADED = new Set(
	LINES.filter(({ id }) => id === 'boston-washington')
		.flatMap(segmentsOf)
		.map(([a, b]) => segmentKey(a, b))
);

export const costClassOf = (segment: NetworkSegment): CostClass | null => {
	const { key, a, b } = segment;
	if (!hasCost(segment) || !(key in TERRAIN)) return null;
	if (UPGRADED.has(key)) return 'upgraded';
	if (MOUNTAIN_ANYWAY.has(key)) return 'mountain';
	return TERRAIN[key] >= MOUNTAIN_CLIMB &&
		kmBetween(stopOf(a), stopOf(b)) >= LEAST_JUDGED_KM
		? 'mountain'
		: 'flat';
};

export interface Cost {
	low: number;
	/** Null when part of it has no high estimate. */
	high: number | null;
}

/** Millions of US dollars, or null when any of it cannot be priced. */
export const costOf = (segments: NetworkSegment[]): Cost | null => {
	let low = 0;
	let high: number | null = 0;
	for (const segment of segments) {
		const costClass = costClassOf(segment);
		if (!costClass) return null;
		const perKm = COST_PER_KM[costClass];
		low += perKm.low * routeKm(segment);
		high =
			high === null || perKm.high === null
				? null
				: high + perKm.high * routeKm(segment);
	}
	return { low, high };
};
