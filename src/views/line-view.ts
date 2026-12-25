// One line at a time, as a strip of stops drawn to scale.

import type L from 'leaflet';
import {
	GROUPS,
	type LineInfo,
	lineById,
	number,
	placeOf,
} from '../catalog';
import { coordOf } from '../network';
import { getState, isPhone, onChange, onPhoneChange, select } from '../state';
import { el, query } from '../util';
import { fade, flyTo } from '../util/motion';
import { stopList, summary } from './line-details';
import { SEGMENT_STYLE } from './network-layer';

const STRIP = {
	left: 16,
	/** Room for the last name, which leans past its stop. */
	right: 96,
	namesY: 86,
	trackY: 104,
	height: 136,
	/** Closest two names can sit without touching. */
	nameGap: 26,
	/** Shortest segment that has room for its distance underneath. */
	kmGap: 52,
};
const STOP_ZOOM = 9;

/** A join is in two zones, but the picker lists it once, under the first. */
const SECTIONS = GROUPS.map(({ key, name, lines }) => ({
	name,
	lines: lines
		.filter(({ groups }) => groups[0] === key)
		.sort(
			(a, b) =>
				Number(b.trunk) - Number(a.trunk) || a.name.localeCompare(b.name)
		),
}));
const ORDER = SECTIONS.flatMap(({ lines }) => lines);

/** Moves crowded names apart, keeping their order and staying inside. */
const spread = (wanted: number[], gap: number, end: number): number[] => {
	const placed: number[] = [];
	for (const [i, x] of wanted.entries()) {
		placed.push(i ? Math.max(x, placed[i - 1] + gap) : x);
	}
	for (let i = placed.length - 1; i >= 0; i--) {
		const limit = i === placed.length - 1 ? end : placed[i + 1] - gap;
		placed[i] = Math.min(placed[i], limit);
	}
	return placed;
};

const SVG = 'http://www.w3.org/2000/svg';
const svgLine = (
	from: [number, number],
	to: [number, number],
	attributes: Record<string, string>
) => {
	const line = document.createElementNS(SVG, 'line');
	const all = {
		x1: String(from[0]),
		y1: String(from[1]),
		x2: String(to[0]),
		y2: String(to[1]),
		...attributes,
	};
	for (const [name, value] of Object.entries(all)) {
		line.setAttribute(name, value);
	}
	return line;
};

export const initLineView = (map: L.Map) => {
	const picker = query<HTMLSelectElement>('#line-picker');
	const strip = query('#line-strip');
	const summaryText = query('#line-summary');

	for (const { name, lines } of SECTIONS) {
		const section = el('optgroup', { label: name });
		for (const line of lines) {
			section.append(
				new Option(line.trunk ? `${line.name} (backhaul)` : line.name, line.id)
			);
		}
		picker.append(section);
	}
	picker.onchange = () => select(picker.value);

	const step = (by: number) => {
		const at = ORDER.findIndex(({ id }) => id === getState().selected);
		select(ORDER[(at + by + ORDER.length) % ORDER.length].id);
	};
	query('#line-previous').onclick = () => step(-1);
	query('#line-next').onclick = () => step(1);

	const drawStrip = (line: LineInfo) => {
		const width = strip.clientWidth;
		const end = width - STRIP.right;
		const perKm = (end - STRIP.left) / line.km;
		const at = [STRIP.left];
		for (const { km } of line.segments) at.push(at[at.length - 1] + km * perKm);
		const names = spread(at, STRIP.nameGap, end);

		const drawing = document.createElementNS(SVG, 'svg');
		drawing.setAttribute('width', String(width));
		drawing.setAttribute('height', String(STRIP.height));
		drawing.setAttribute('aria-hidden', 'true');
		for (const [i, { type }] of line.segments.entries()) {
			const { color, dash } = SEGMENT_STYLE[type];
			drawing.append(
				svgLine([at[i], STRIP.trackY], [at[i + 1], STRIP.trackY], {
					stroke: color,
					'stroke-width': line.trunk ? '8' : '5',
					...(dash && { 'stroke-dasharray': dash }),
				})
			);
		}
		for (const [i, x] of at.entries()) {
			drawing.append(
				svgLine([x, STRIP.trackY], [names[i], STRIP.namesY], {
					stroke: '#808080',
					'stroke-width': '1',
				})
			);
			const dot = document.createElementNS(SVG, 'circle');
			dot.setAttribute('cx', String(x));
			dot.setAttribute('cy', String(STRIP.trackY));
			dot.setAttribute('r', '4.5');
			dot.setAttribute('class', 'dot');
			drawing.append(dot);
		}

		const stops = line.stops.map((stop, i) => {
			const button = el(
				'button',
				{
					type: 'button',
					style: `left:${names[i]}px;bottom:${STRIP.height - STRIP.namesY}px`,
					'aria-label': `${stop.name}, ${placeOf(stop)}. Center the map here`,
				},
				stop.name
			);
			button.onclick = () =>
				flyTo(map, coordOf(stop), Math.max(map.getZoom(), STOP_ZOOM));
			return button;
		});
		const distances = line.segments.flatMap(({ km }, i) => {
			const gap = at[i + 1] - at[i];
			if (gap < STRIP.kmGap) return [];
			return el(
				'span',
				{ class: 'km', style: `left:${at[i]}px;width:${gap}px` },
				`${number(km)} km`
			);
		});
		strip.replaceChildren(drawing, ...stops, ...distances);
	};

	const refresh = () => {
		if (getState().view !== 'line') return;
		const line = lineById(getState().selected);
		if (!line) {
			// The view is about one line, so it always has one.
			select(ORDER[0].id);
			return;
		}
		picker.value = line.id;
		summaryText.textContent = summary(line);
		strip.classList.toggle('as-list', isPhone());
		if (isPhone()) strip.replaceChildren(stopList(line));
		else drawStrip(line);
	};

	refresh();
	onChange((now, before) => {
		if (now.view === before.view && now.selected === before.selected) return;
		refresh();
		if (now.view === 'line') void fade(strip, 'in');
	});
	onPhoneChange(refresh);
	let width = strip.clientWidth;
	new ResizeObserver(() => {
		if (strip.clientWidth === width) return;
		width = strip.clientWidth;
		refresh();
	}).observe(strip);
};
