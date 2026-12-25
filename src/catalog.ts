// Every line with the facts the views show, grouped the way the page lists them.

import ranks from 'virtual:ranking';
import { LINES } from './data/lines';
import {
	type Project,
	PROJECTS,
	type Status,
	STATUSES,
} from './data/projects';
import type { StopId } from './data/stops';
import { ZONES, type ZoneId } from './data/zones';
import {
	countryOf,
	kmBetween,
	segmentKey,
	segmentsOf,
	stopOf,
	zonesOf,
} from './network';
import type { LineRank } from './ranking';
import type { Line, Stop } from './types';

export type SegmentType = 'local' | 'interstate' | 'country';

export interface Segment {
	a: Stop;
	b: Stop;
	km: number;
	type: SegmentType;
	/** The real project it is part of, if any. */
	project: Project | undefined;
}

export type GroupKey = ZoneId | 'outside';

export interface LineInfo {
	id: string;
	/** 'Boston to Washington' */
	name: string;
	trunk: boolean;
	stopIds: StopId[];
	stops: Stop[];
	segments: Segment[];
	km: number;
	rank: LineRank;
	projects: Project[];
	/** A join is in both its zones. */
	groups: GroupKey[];
}

export interface Group {
	key: GroupKey;
	name: string;
	lines: LineInfo[];
}

const segmentType = (a: Stop, b: Stop): SegmentType => {
	if (countryOf(a) !== countryOf(b)) return 'country';
	return a.subdivision === b.subdivision ? 'local' : 'interstate';
};

const projectOf = new Map(
	PROJECTS.flatMap((project) =>
		segmentsOf(project).map(([a, b]) => [segmentKey(a, b), project])
	)
);

const describe = (line: Line): LineInfo => {
	const stops = line.stops.map(stopOf);
	const segments = segmentsOf(line).map((pair): Segment => {
		const [a, b] = pair.map(stopOf);
		return {
			a,
			b,
			km: kmBetween(a, b),
			type: segmentType(a, b),
			project: projectOf.get(segmentKey(...pair)),
		};
	});
	const zones = zonesOf(line);
	return {
		id: line.id,
		name: `${stops[0].name} to ${stops[stops.length - 1].name}`,
		trunk: line.trunk ?? false,
		stopIds: line.stops,
		stops,
		segments,
		km: segments.reduce((sum, { km }) => sum + km, 0),
		rank: ranks[line.id],
		projects: [
			...new Set(segments.flatMap(({ project }) => project ?? [])),
		],
		groups: zones.length ? zones : ['outside'],
	};
};

export const LINE_INFO: LineInfo[] = LINES.map(describe);

/** How many lines the ranking could price. */
export const RANKED_COUNT = LINE_INFO.filter(({ rank }) => rank.place).length;

/** Furthest along first. */
const PROGRESS: Status[] = ['operating', 'construction', 'planned'];
/** Everything happening somewhere on a line. */
export const statusesOf = ({ projects }: LineInfo): Status[] =>
	PROGRESS.filter((status) =>
		projects.some((project) => project.status === status)
	);

/** The furthest along, as 'Operating' or 'Part under construction'. */
export const statusLabel = (
	line: LineInfo
): { status: Status; text: string } | undefined => {
	const status = statusesOf(line).at(0);
	if (!status) return undefined;
	const name = STATUSES[status];
	const whole = line.segments.every(({ project }) => project?.status === status);
	return { status, text: whole ? name : `Part ${name.toLowerCase()}` };
};

const byId = new Map(LINE_INFO.map((line) => [line.id, line]));
export const lineById = (id: string | null): LineInfo | undefined =>
	id === null ? undefined : byId.get(id);

const groupOf = (key: GroupKey, name: string): Group => ({
	key,
	name,
	lines: LINE_INFO.filter(({ groups }) => groups.includes(key)),
});

export const GROUPS: Group[] = [
	...(Object.keys(ZONES) as ZoneId[]).map((zone) =>
		groupOf(zone, ZONES[zone].name)
	),
	groupOf('outside', 'Rest of the Americas'),
];

const KM_TO_MI = 0.6213712;
export const number = (value: number): string =>
	Math.round(value).toLocaleString('en-US');
export const distance = (km: number): string =>
	`${number(km)} km, ${number(km * KM_TO_MI)} mi`;

/** Millions of people, as '283M'. */
export const millions = (value: number): string =>
	`${value < 9.95 ? value.toFixed(1) : number(value)}M`;
/** Millions of US dollars, as '$14.5B'. */
export const billions = (value: number): string =>
	`$${(value / 1000).toFixed(1)}B`;
export const percent = (value: number): string =>
	`${(value * 100).toFixed(1)}%`;

const countryNames = new Intl.DisplayNames('en', { type: 'region' });
/** What to write after a stop's name: 'MA', 'ON', or 'Mexico'. */
export const placeOf = (stop: Stop): string => {
	const country = countryOf(stop);
	return country === 'US' || country === 'CA'
		? stop.subdivision.slice(3)
		: (countryNames.of(country) ?? country);
};
