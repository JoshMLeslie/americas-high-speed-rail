// A line's distance, cost, and stops, shared by all three views.

import { distance, type LineInfo, number, placeOf } from '../catalog';
import { el } from '../util';
import { SEGMENT_STYLE } from './network-layer';

export const facts = (line: LineInfo): HTMLElement =>
	el(
		'dl',
		{ class: 'facts' },
		el('dt', {}, 'Straight-line distance'),
		el('dd', {}, distance(line.km)),
		el('dt', {}, 'Cost'),
		el('dd', {}, 'Not estimated yet')
	);

export const stopList = (line: LineInfo): HTMLElement =>
	el(
		'ol',
		{ class: 'stops' },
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
