// Which lines are on the map. A line can belong to several groups, such as a
// join between two zones, but it is only ever drawn once.

import L from 'leaflet';
import type { StopId } from './data/stops';
import { drawLine, drawOutline } from './mapping/draw';
import { coordOf, stopOf } from './network';
import type { Line } from './types';

export interface Group {
	lines: Line[];
	/** What to fly to and outline. */
	stops: StopId[];
}

export class ShownLines {
	private groups = new Map<string, Group>();
	private layers = new Map<string, L.FeatureGroup>();
	private outlines = new Map<string, L.Polygon | null>();
	private outlined = false;
	private listeners: (() => void)[] = [];

	constructor(private map: L.Map) {}

	has(key: string): boolean {
		return this.groups.has(key);
	}

	show(key: string, group: Group) {
		this.groups.set(key, group);
		this.outlines.get(key)?.remove();
		this.outlines.set(key, drawOutline(group.stops));
		this.refresh();
	}

	hide(key: string) {
		this.groups.delete(key);
		this.refresh();
	}

	hideAll() {
		this.groups.clear();
		this.refresh();
	}

	/** Runs after any change to what is shown. */
	onChange(listener: () => void) {
		this.listeners.push(listener);
	}

	setOutlined(outlined: boolean) {
		this.outlined = outlined;
		this.refresh();
	}

	flyTo(key: string) {
		const group = this.groups.get(key);
		if (!group) return;
		const bounds = L.latLngBounds(
			group.stops.map((id) => coordOf(stopOf(id)))
		);
		this.map.flyToBounds(bounds.pad(0.1), { duration: 0.5, maxZoom: 6 });
	}

	private refresh() {
		const wanted = new Map<string, Line>();
		for (const { lines } of this.groups.values()) {
			for (const line of lines) wanted.set(line.id, line);
		}
		for (const [id, line] of wanted) {
			const layer = this.layers.get(id) ?? drawLine(this.map, line);
			this.layers.set(id, layer);
			if (!this.map.hasLayer(layer)) layer.addTo(this.map);
		}
		for (const [id, layer] of this.layers) {
			if (!wanted.has(id)) layer.remove();
		}
		for (const [key, outline] of this.outlines) {
			if (this.outlined && this.groups.has(key)) {
				outline?.addTo(this.map);
			} else {
				outline?.remove();
			}
		}
		for (const listener of this.listeners) listener();
	}
}
