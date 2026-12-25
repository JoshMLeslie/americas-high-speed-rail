// The key under the map. A stretch of track has a line style, a thickness, and
// sometimes a pink band, all at once, so the key is three groups and its
// samples are drawn the way the map draws them.

import type { SegmentType } from '../catalog';
import { type Status, STATUSES } from '../data/projects';
import {
	COUNTY_OPACITY,
	COUNTY_STEPS,
} from '../mapping/counties';
import { CITY_STYLE } from '../mapping/major-cities';
import { el, query, svg } from '../util';
import { BOUNDARY_BOXES, BOUNDARY_STYLE } from './layers';
import {
	PROJECT_BAND,
	PROJECT_COLOR,
	SEGMENT_STYLE,
} from './network-layer';

const HEIGHT = 12;
const THIN = 3;
const THICK = 6;

interface Track {
	type: SegmentType;
	thick?: boolean;
	status?: Status;
	width?: number;
}

const picture = (width: number, ...shapes: SVGElement[]) => {
	const drawing = svg('svg', {
		class: 'sample',
		width,
		height: HEIGHT,
		'aria-hidden': 'true',
	});
	drawing.append(...shapes);
	return drawing;
};

const track = ({ type, thick, status, width = 32 }: Track) => {
	const ends = { x1: 0, x2: width, y1: HEIGHT / 2, y2: HEIGHT / 2 };
	const { color, dash } = SEGMENT_STYLE[type];
	const line = svg('line', {
		...ends,
		stroke: color,
		'stroke-width': thick ? THICK : THIN,
		...(dash && { 'stroke-dasharray': dash }),
	});
	if (!status) return picture(width, line);
	const { opacity = 1, dashArray } = PROJECT_BAND[status];
	const band = svg('line', {
		...ends,
		stroke: PROJECT_COLOR,
		'stroke-width': HEIGHT - 1,
		'stroke-opacity': opacity,
		...(dashArray && { 'stroke-dasharray': String(dashArray) }),
	});
	return picture(width, band, line);
};

const entry = (samples: SVGElement[], name: string, means?: string) =>
	el(
		'li',
		// With no sample, it is only its explanation, and goes when that does.
		samples.length ? {} : { class: 'words' },
		...samples,
		el(
			'span',
			{},
			name,
			...(means ? [el('span', { class: 'means' }, `, ${means}`)] : [])
		)
	);
const group = (title: string, ...entries: Node[]) =>
	el('section', {}, el('h3', {}, title), el('ul', {}, ...entries));

const layerGroup = (
	title: string,
	boxes: string,
	...content: Node[]
): HTMLElement => {
	const section = el('section', { hidden: true }, el('h3', {}, title), ...content);
	const all = [...document.querySelectorAll<HTMLInputElement>(boxes)];
	for (const box of all) {
		box.addEventListener('change', () => {
			section.hidden = !all.some(({ checked }) => checked);
		});
	}
	return section;
};

export const initKey = () => {
	const status = (key: Status) =>
		entry([track({ type: 'local', status: key })], STATUSES[key]);

	query('#key').append(
		group(
			'Line',
			entry(
				[track({ type: 'local' }), track({ type: 'local', thick: true })],
				'Local',
				'in one state or province'
			),
			entry(
				[
					track({ type: 'interstate' }),
					track({ type: 'interstate', thick: true }),
				],
				'Interstate',
				'between states or provinces'
			),
			entry(
				[track({ type: 'country', width: 48 })],
				'Country',
				'between countries'
			)
		),
		group(
			'Thick',
			entry(
				[track({ type: 'local', thick: true })],
				'Backhaul',
				'the main line of a zone'
			)
		),
		group(
			'Pink band',
			status('operating'),
			status('construction'),
			status('planned'),
			entry([], 'None', 'only proposed')
		),
		layerGroup(
			'Zone outlines',
			'#show-outlines',
			picture(
				22,
				svg('rect', {
					x: 1,
					y: 1,
					width: 20,
					height: 10,
					fill: '#ff0000',
					'fill-opacity': 0.06,
					stroke: '#ff0000',
					'stroke-width': 2,
				})
			)
		),
		layerGroup(
			'Largest US cities',
			'#show-major-cities',
			picture(
				12,
				svg('circle', {
					cx: 6,
					cy: 6,
					r: 4,
					fill: CITY_STYLE.color,
					'fill-opacity': CITY_STYLE.fillOpacity,
					stroke: CITY_STYLE.color,
					'stroke-width': 2,
				})
			)
		),
		layerGroup(
			'County population',
			'#show-counties',
			el(
				'ul',
				{ class: 'scale' },
				...[...COUNTY_STEPS].reverse().map(({ label, color }) =>
					el(
						'li',
						{},
						picture(
							18,
							svg('rect', {
								width: 18,
								height: HEIGHT,
								fill: color,
								'fill-opacity': COUNTY_OPACITY,
								stroke: '#808080',
							})
						),
						label
					)
				)
			)
		),
		layerGroup(
			'Boundaries',
			BOUNDARY_BOXES,
			picture(
				24,
				svg('line', {
					x1: 0,
					x2: 24,
					y1: 6,
					y2: 6,
					stroke: BOUNDARY_STYLE.color,
					'stroke-opacity': BOUNDARY_STYLE.opacity,
					'stroke-width': BOUNDARY_STYLE.weight,
				})
			)
		)
	);

	// Closed on phones, the key is its three titles over a few samples.
	const chunk = (title: string, ...samples: SVGElement[]) =>
		el('span', {}, title, el('span', { class: 'samples' }, ...samples));
	query('#key-button').append(
		chunk(
			'Line',
			track({ type: 'local', width: 20 }),
			track({ type: 'interstate', width: 20 }),
			track({ type: 'country', width: 48 })
		),
		chunk('Thick', track({ type: 'local', thick: true, width: 24 })),
		chunk(
			'Pink band',
			track({ type: 'local', status: 'operating', width: 22 }),
			track({ type: 'local', status: 'construction', width: 26 }),
			track({ type: 'local', status: 'planned', width: 22 })
		)
	);
};
