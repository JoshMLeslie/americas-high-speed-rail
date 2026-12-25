// A line's numbers and stops, shared by all three views.

import {
	billions,
	distance,
	type LineInfo,
	millions,
	number,
	percent,
	placeOf,
	RANKED_COUNT,
} from '../catalog';
import { STATUSES } from '../data/projects';
import type { Cost } from '../ranking/costs';
import { el } from '../util';
import { SEGMENT_STYLE } from './network-layer';

const costText = ({ low, high }: Cost): string =>
	high === null
		? `${billions(low)}, no high estimate`
		: `${billions(low)} to ${billions(high)}`;

const range = (low: number, high: number | null): string =>
	high === null ? percent(low) : `${percent(high)} to ${percent(low)}`;

/** Most of a line's return can rest on trips the model was not built for. */
const MOSTLY = 0.5;

/** One sentence for where there is no room for the table. */
export const summary = (line: LineInfo): string => {
	const { place, network } = line.rank;
	const ranking =
		place && network
			? `Ranked ${place} of ${RANKED_COUNT}, with a yearly return of ${range(network.low, network.high)}.`
			: 'Not ranked.';
	const real = line.projects.map(
		({ name, status }) => `${name}: ${STATUSES[status].toLowerCase()}.`
	);
	return [
		`${distance(line.km)} in straight lines, ${line.stops.length} stops.`,
		ranking,
		...real,
	].join(' ');
};

const month = new Intl.DateTimeFormat('en-US', {
	month: 'long',
	year: 'numeric',
	timeZone: 'UTC',
});

/** What is really happening on the line, with where that comes from. */
const projectList = (line: LineInfo): HTMLElement[] =>
	line.projects.map(({ name, status, note, source, asOf }) =>
		el(
			'div',
			{ class: `project ${status}` },
			el('p', {}, el('strong', {}, `${STATUSES[status]}: `), name),
			el(
				'p',
				{ class: 'quiet' },
				`${note} `,
				el(
					'a',
					{ href: source, target: '_blank', rel: 'noopener' },
					`Source, ${month.format(new Date(asOf))}`
				)
			)
		)
	);

export const facts = (line: LineInfo): HTMLElement => {
	const { place, network, alone, riders, longTripShare } = line.rank;
	const rows: [string, string][] = [
		['Straight-line distance', distance(line.km)],
	];
	let note = '';
	if (place && network) {
		rows.unshift(['Rank', `${place} of ${RANKED_COUNT}`]);
		rows.push(['Riders, all lines built', `${millions(riders)} a year`]);
		// All its track, since shared stretches still have to be built.
		if (alone) rows.push(['Cost', costText(alone.cost)]);
		rows.push(['Return, all lines built', `${range(network.low, network.high)} a year`]);
		if (alone) {
			rows.push(['Return, built alone', `${range(alone.low, alone.high)} a year`]);
		}
		if (longTripShare > MOSTLY) {
			note = `${number(longTripShare * 100)}% of the return is from trips over 821 km, longer than most of the data behind the model.`;
		}
	} else {
		note = alone
			? 'Not ranked, because other lines use all of its track.'
			: 'Not ranked, because costs are only sourced for the USA and Canada.';
	}
	return el(
		'div',
		{},
		el(
			'dl',
			{ class: 'facts' },
			...rows.flatMap(([name, value]) => [
				el('dt', {}, name),
				el('dd', {}, value),
			])
		),
		...(note ? [el('p', { class: 'note' }, note)] : []),
		...projectList(line)
	);
};

export const stopList = (line: LineInfo): HTMLElement =>
	el(
		'ol',
		{ class: 'stops', 'aria-label': `${line.stops.length} stops` },
		...line.stops.map((stop, i) => {
			const item = el(
				'li',
				{},
				stop.name,
				el('span', { class: 'quiet' }, `, ${placeOf(stop)}`)
			);
			const segment = line.segments.at(i);
			if (segment) {
				item.append(
					el('span', { class: `track ${segment.type}`, 'aria-hidden': 'true' }),
					el(
						'span',
						{ class: 'leg' },
						el('span', { class: 'quiet' }, SEGMENT_STYLE[segment.type].label),
						el('span', {}, `${number(segment.km)} km`)
					)
				);
			}
			return item;
		})
	);
