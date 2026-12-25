// Draws the lines, the selected line, zone outlines, and city labels.

import concaveman from 'concaveman';
import L from 'leaflet';
import {
	GROUPS,
	LINE_INFO,
	type LineInfo,
	lineById,
	type SegmentType,
} from '../catalog';
import type { Status } from '../data/projects';
import type { StopId } from '../data/stops';
import { coordOf, stopOf, zoneOf } from '../network';
import {
	getState,
	isFiltered,
	isPhone,
	isShown,
	onChange,
	onPhoneChange,
	select,
} from '../state';
import type { Coord } from '../types';
import { query } from '../util';
import {
	fade,
	flyToBounds,
	type FrameOptions,
	jumpToBounds,
} from '../util/motion';

export const SEGMENT_STYLE: Record<
	SegmentType,
	{ label: string; color: string; dash?: string }
> = {
	local: { label: 'Local', color: '#0000ff' },
	interstate: { label: 'Interstate', color: '#008000', dash: '4' },
	country: { label: 'Country', color: '#ffa500', dash: '16' },
};

/** Lowest first. Leaflet's own shapes are at 400 and its popups at 700. */
const PANES = {
	projects: 405,
	network: 410,
	outlines: 420,
	hits: 430,
	chosen: 440,
	labels: 460,
};

/** A band under the line, so its own color still shows the borders. */
export const PROJECT_BAND: Record<Status, L.PolylineOptions> = {
	operating: { opacity: 0.85 },
	construction: { opacity: 0.85, dashArray: '10 6' },
	planned: { opacity: 0.3 },
};
export const PROJECT_COLOR = '#c2187a';

const WIDEST_ZOOM = 3;
const BAND_EXTRA = 7;
const lineWeight = (zoom: number) => (zoom < 3 ? 1.5 : zoom < 5 ? 2 : 3);
const dotRadius = (zoom: number) => Math.min(5, Math.max(1, zoom - 1.5));
const hitWeight = () => (isPhone() ? 24 : 14);

type Box = [left: number, top: number, right: number, bottom: number];
const overlaps = (a: Box, b: Box) =>
	a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

interface DrawnLine {
	line: LineInfo;
	shape: L.LayerGroup<L.Polyline>;
	/** Bands under the parts that are real projects. */
	projects: L.LayerGroup<L.Polyline>;
	hit: L.Polyline;
	shown: boolean;
}

/** Draw past the edges, so lines are there when the map flies over them. */
L.Renderer.mergeOptions({ padding: 0.75 });

/**
 * Sets a line's width. Leaflet stretches lines while the map flies, and
 * --unstretch cancels that out, so they keep their width.
 */
const setWeight = (path: L.Path, weight: number) => {
	path.setStyle({ weight });
	const element = path.getElement() as SVGElement | undefined;
	if (!element) return;
	const steady = (size: string | number) =>
		`calc(${size}px * var(--unstretch, 1))`;
	element.style.strokeWidth = steady(weight);
	const { dashArray } = path.options;
	if (dashArray) {
		element.style.strokeDasharray = String(dashArray)
			.split(' ')
			.map(steady)
			.join(' ');
	}
};

export class NetworkLayer {
	private lines: DrawnLine[];
	private dots = new Map<StopId, L.CircleMarker>();
	private chosen = L.layerGroup();
	private outlines = L.layerGroup();
	private showOutlines = false;
	private showLabels = false;
	/** Clicks go elsewhere while measuring. */
	private clickable = true;
	/** Set once someone moves the map, so it stops reframing itself. */
	private movedByHand = false;
	private framing = false;
	/** Whether labels are hidden for a zoom, and so should fade back. */
	private labelsHidden = false;

	constructor(private map: L.Map) {
		for (const [name, zIndex] of Object.entries(PANES)) {
			map.createPane(name).style.zIndex = String(zIndex);
		}
		for (const name of ['chosen', 'labels', 'outlines']) {
			this.pane(name).style.pointerEvents = 'none';
		}
		this.chosen.addTo(map);
		this.outlines.addTo(map);
		this.lines = LINE_INFO.map((line) => this.createLine(line));

		const { style } = map.getContainer();
		let drawnAt = map.getZoom();
		map.on('zoomstart', () => {
			drawnAt = map.getZoom();
			this.pane('labels').style.visibility = 'hidden';
			this.labelsHidden = true;
		});
		map.on('zoom', () => {
			style.setProperty('--unstretch', String(2 ** (drawnAt - map.getZoom())));
		});
		map.on('zoomend', () => {
			style.removeProperty('--unstretch');
			this.restyle();
		});
		map.on('moveend', () => {
			this.drawLabels();
			if (this.labelsHidden) void fade(this.pane('labels'), 'in');
			this.labelsHidden = false;
		});
		map.on('movestart', () => {
			if (!this.framing) this.movedByHand = true;
		});
		onPhoneChange(() => {
			for (const { hit } of this.lines) hit.setStyle({ weight: hitWeight() });
		});
		new ResizeObserver(() => {
			if (this.movedByHand) map.invalidateSize({ animate: false });
			else this.frame({ fly: false });
		}).observe(map.getContainer());

		onChange((now, before) => {
			this.refresh();
			if (now.selected && now.selected !== before.selected) {
				void fade(this.pane('chosen'), 'in');
			}
			if (
				(now.selected && now.selected !== before.selected) ||
				now.city !== before.city ||
				now.subdivision !== before.subdivision ||
				now.status !== before.status
			) {
				this.frame({ fly: true });
			}
		});
		this.refresh();
		this.frame({ fly: false });
	}

	setLabels(shown: boolean) {
		this.showLabels = shown;
		this.drawLabels();
	}

	setOutlines(shown: boolean) {
		this.showOutlines = shown;
		this.drawOutlines();
	}

	setClickable(clickable: boolean) {
		this.clickable = clickable;
	}

	/** Fits the selected line, the filtered lines, or everything. */
	private frame({ fly }: { fly: boolean }) {
		const selected = lineById(getState().selected);
		const filtered = isFiltered() ? LINE_INFO.filter(isShown) : [];
		const lines = selected
			? [selected]
			: filtered.length
				? filtered
				: LINE_INFO;
		const padding = selected || filtered.length ? (isPhone() ? 22 : 48) : 8;
		// Keep clear of the card: below on phones, on the right elsewhere.
		const card = query('#line-card');
		const below = isPhone() ? card.offsetHeight : 0;
		const beside = isPhone() ? 0 : card.offsetWidth;
		this.framing = true;
		this.movedByHand = false;
		this.map.invalidateSize({ animate: false });
		const bounds = L.latLngBounds(
			lines.flatMap(({ stops }) => stops.map(coordOf))
		);
		const options: FrameOptions = {
			maxZoom: 9,
			paddingTopLeft: [padding, padding],
			paddingBottomRight: [padding + beside, padding + below],
		};
		// On a short map, crop the far ends instead of shrinking everything.
		if (lines === LINE_INFO && !isPhone()) options.minZoom = WIDEST_ZOOM;
		if (fly) flyToBounds(this.map, bounds, options);
		else jumpToBounds(this.map, bounds, options);
		this.framing = false;
	}

	private pane(name: string): HTMLElement {
		return this.map.getPane(name) as HTMLElement;
	}

	private createLine(line: LineInfo): DrawnLine {
		const shape = L.layerGroup(
			line.segments.map(({ a, b, type }) =>
				L.polyline([coordOf(a), coordOf(b)], {
					pane: 'network',
					interactive: false,
					color: SEGMENT_STYLE[type].color,
					dashArray: SEGMENT_STYLE[type].dash,
					lineCap: 'butt',
					opacity: 0.55,
				})
			)
		);
		const projects = L.layerGroup(
			line.segments.flatMap(({ a, b, project }) =>
				project
					? L.polyline([coordOf(a), coordOf(b)], {
							pane: 'projects',
							interactive: false,
							color: PROJECT_COLOR,
							lineCap: 'butt',
							...PROJECT_BAND[project.status],
						})
					: []
			)
		);
		const hit = L.polyline(line.stops.map(coordOf), {
			pane: 'hits',
			opacity: 0,
			weight: hitWeight(),
		});
		hit.bindTooltip(line.name, { sticky: true });
		hit.on('click', (event) => {
			if (!this.clickable) return;
			L.DomEvent.stopPropagation(event);
			select(this.nearest(event.containerPoint, line).id);
		});
		for (const id of line.stopIds) {
			if (this.dots.has(id)) continue;
			this.dots.set(
				id,
				L.circleMarker(coordOf(stopOf(id)), {
					pane: 'network',
					interactive: false,
					stroke: false,
					className: 'stop-dot',
					fillColor: '#333333',
					fillOpacity: 1,
				})
			);
		}
		return { line, shape, projects, hit, shown: false };
	}

	/** Clickable areas overlap, so take the closest line, or a backhaul on a tie. */
	private nearest(point: L.Point, fallback: LineInfo): LineInfo {
		let best = fallback;
		let least = Infinity;
		for (const { line } of this.lines) {
			if (!isShown(line)) continue;
			const points = line.stops.map((stop) =>
				this.map.latLngToContainerPoint(coordOf(stop))
			);
			for (let i = 1; i < points.length; i++) {
				const away =
					L.LineUtil.pointToSegmentDistance(point, points[i - 1], points[i]) -
					(line.trunk ? 1 : 0);
				if (away < least) {
					least = away;
					best = line;
				}
			}
		}
		return best;
	}

	private shownStops(): Set<StopId> {
		return new Set(LINE_INFO.filter(isShown).flatMap(({ stopIds }) => stopIds));
	}

	private setShown(drawn: DrawnLine, shown: boolean) {
		if (drawn.shown === shown) return;
		drawn.shown = shown;
		const { map } = this;
		const { shape, projects, hit } = drawn;
		if (shown) hit.addTo(map);
		else hit.remove();
		for (const group of [projects, shape]) {
			if (shown) group.addTo(map);
			const fades = group
				.getLayers()
				.map((segment) =>
					fade((segment as L.Polyline).getElement(), shown ? 'in' : 'out')
				);
			if (shown) continue;
			void Promise.all(fades).then(() => {
				// It may have been turned back on in the meantime.
				if (!drawn.shown) group.remove();
			});
		}
	}

	private refresh() {
		const { map } = this;
		for (const drawn of this.lines) this.setShown(drawn, isShown(drawn.line));
		const stops = this.shownStops();
		for (const [id, dot] of this.dots) {
			if (stops.has(id)) dot.addTo(map).bringToFront();
			else dot.remove();
		}
		this.restyle();
		this.drawOutlines();
		this.drawLabels();
	}

	private restyle() {
		const zoom = this.map.getZoom();
		for (const { line, shape, projects } of this.lines) {
			const weight = lineWeight(zoom) * (line.trunk ? 2 : 1);
			shape.eachLayer((segment) => setWeight(segment as L.Polyline, weight));
			projects.eachLayer((segment) =>
				setWeight(segment as L.Polyline, weight + BAND_EXTRA)
			);
		}
		for (const dot of this.dots.values()) dot.setRadius(dotRadius(zoom));
		this.drawChosen();
	}

	private drawChosen() {
		this.chosen.clearLayers();
		const line = lineById(getState().selected);
		for (const pane of ['network', 'projects']) {
			this.pane(pane).style.opacity = line ? '0.35' : '1';
		}
		if (!line) return;

		const zoom = this.map.getZoom();
		const weight = lineWeight(zoom) * (line.trunk ? 2 : 1) + 2;
		const base = { pane: 'chosen', interactive: false, opacity: 1 };
		L.polyline(line.stops.map(coordOf), {
			...base,
			color: '#ffffff',
			weight: weight + BAND_EXTRA,
		}).addTo(this.chosen);
		for (const { a, b, type, project } of line.segments) {
			if (project) {
				L.polyline([coordOf(a), coordOf(b)], {
					...base,
					color: PROJECT_COLOR,
					lineCap: 'butt',
					weight: weight + BAND_EXTRA,
					...PROJECT_BAND[project.status],
				}).addTo(this.chosen);
			}
			L.polyline([coordOf(a), coordOf(b)], {
				...base,
				color: SEGMENT_STYLE[type].color,
				dashArray: SEGMENT_STYLE[type].dash,
				lineCap: 'butt',
				weight,
			}).addTo(this.chosen);
		}
		for (const stop of line.stops) {
			L.circleMarker(coordOf(stop), {
				...base,
				radius: zoom < 5 ? 4 : 5,
				color: '#ffffff',
				weight: 1.5,
				fillColor: '#333333',
				fillOpacity: 1,
				className: 'stop-dot',
			}).addTo(this.chosen);
		}
		this.chosen.eachLayer((layer) => {
			if (layer instanceof L.CircleMarker) return;
			setWeight(layer as L.Polyline, (layer as L.Polyline).options.weight ?? 3);
		});
	}

	private drawOutlines() {
		this.outlines.clearLayers();
		if (!this.showOutlines) return;
		const { groups } = getState();
		for (const { key, lines } of GROUPS) {
			if (key === 'outside' || !groups.has(key)) continue;
			// A zone frames its own stops, not the far ends of its joins.
			const stops = new Set(
				lines
					.flatMap(({ stopIds }) => stopIds)
					.filter((id) => zoneOf(id) === key)
			);
			const coords = [...stops].map((id) => coordOf(stopOf(id)));
			L.polygon(concaveman(coords, Infinity) as Coord[], {
				pane: 'outlines',
				interactive: false,
				color: 'red',
				weight: 2,
				fillOpacity: 0.06,
			}).addTo(this.outlines);
		}
	}

	/**
	 * The selected line's stops always get a label, in the least crowded spot.
	 * Other cities get one only where there is room.
	 */
	private drawLabels() {
		const pane = this.pane('labels');
		pane.replaceChildren();
		pane.style.visibility = '';

		const size = this.map.getSize();
		const origin = this.map.containerPointToLayerPoint([0, 0]);
		const context = document.createElement('canvas').getContext('2d');
		if (!context) return;
		const { fontFamily } = getComputedStyle(document.body);
		const taken: Box[] = [];
		const lineMarks: Box[] = [];

		const place = (id: StopId, strong: boolean) => {
			const stop = stopOf(id);
			const at = this.map.latLngToContainerPoint(coordOf(stop));
			if (at.x < 0 || at.y < 0 || at.x > size.x || at.y > size.y) return;
			context.font = `${strong ? '700 13px' : '12px'} ${fontFamily}`;
			const w = context.measureText(stop.name).width + 2;
			const h = 16;
			const d = strong ? 9 : dotRadius(this.map.getZoom()) + 3;
			const spots = [
				[d, -h / 2],
				[-d - w, -h / 2],
				[d - 2, d - 6],
				[d - 2, -d - h + 6],
				[-d - w + 2, d - 6],
				[-d - w + 2, -d - h + 6],
				[-w / 2, d],
				[-w / 2, -d - h],
			];
			let best: Box | undefined;
			let least = Infinity;
			for (const [x, y] of spots) {
				const box: Box = [at.x + x, at.y + y, at.x + x + w, at.y + y + h];
				const clashes = taken.filter((other) => overlaps(box, other)).length;
				const offEdge =
					box[0] < 2 ||
					box[1] < 2 ||
					box[2] > size.x - 2 ||
					box[3] > size.y - 2;
				if (!strong && (clashes || offEdge)) continue;
				const cost =
					clashes * 50 +
					(offEdge ? 100 : 0) +
					lineMarks.filter((mark) => overlaps(box, mark)).length;
				if (cost < least) {
					least = cost;
					best = box;
				}
				if (!cost) break;
			}
			if (!best) return;
			taken.push(best);
			const label = document.createElement('span');
			label.className = strong ? 'city-label chosen' : 'city-label';
			label.textContent = stop.name;
			label.style.left = `${Math.round(best[0] + origin.x)}px`;
			label.style.top = `${Math.round(best[1] + origin.y)}px`;
			pane.append(label);
		};

		const line = lineById(getState().selected);
		if (line) {
			const points = line.stops.map((stop) =>
				this.map.latLngToContainerPoint(coordOf(stop))
			);
			for (const [i, point] of points.entries()) {
				taken.push([point.x - 5, point.y - 5, point.x + 5, point.y + 5]);
				if (!i) continue;
				const from = points[i - 1];
				const steps = Math.min(200, Math.ceil(from.distanceTo(point) / 6));
				for (let step = 0; step <= steps; step++) {
					const x = from.x + ((point.x - from.x) * step) / steps;
					const y = from.y + ((point.y - from.y) * step) / steps;
					lineMarks.push([x - 3, y - 3, x + 3, y + 3]);
				}
			}
			for (const id of line.stopIds) place(id, true);
		}
		if (!this.showLabels) return;

		const uses = new Map<StopId, number>();
		for (const { stopIds } of LINE_INFO.filter(isShown)) {
			for (const id of stopIds) uses.set(id, (uses.get(id) ?? 0) + 1);
		}
		// Busiest first, since they matter most when space runs out.
		for (const [id] of [...uses].sort((a, b) => b[1] - a[1])) {
			if (!line?.stopIds.includes(id)) place(id, false);
		}
	}
}
