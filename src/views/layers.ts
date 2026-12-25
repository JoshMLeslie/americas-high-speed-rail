// What is drawn on the map besides the lines: the base layer, city labels,
// zone outlines, cities, counties, and boundaries.

import type { GeoJsonObject } from 'geojson';
import L from 'leaflet';
import { countyLayer } from '../mapping/counties';
import { majorCityLayer } from '../mapping/major-cities';
import { fetchJSON, query } from '../util';
import type { NetworkLayer } from './network-layer';

const BASE_LAYERS: Record<string, [url: string, attribution: string]> = {
	map: [
		'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
		'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>',
	],
	topographic: [
		'https://opentopomap.org/{z}/{x}/{y}.png',
		'<a href="https://opentopomap.org" target="_blank">OpenTopoMap</a>, &copy; <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank">CC-BY-SA</a>',
	],
};

export const BOUNDARY_STYLE = { color: '#444444', opacity: 0.6, weight: 1.5 };

const initBaseLayers = (map: L.Map) => {
	const choice = query<HTMLSelectElement>('#base-layer');
	let shown: L.TileLayer | undefined;
	const show = () => {
		const [url, attribution] = BASE_LAYERS[choice.value];
		shown?.remove();
		shown = L.tileLayer(url, { attribution, maxZoom: 12 }).addTo(map);
	};
	choice.onchange = show;
	show();
};

const loaded = new Map<string, Promise<L.Layer>>();
/** Loads a layer once, or again if it failed. */
const load = (key: string, get: () => Promise<L.Layer>): Promise<L.Layer> => {
	const layer = loaded.get(key) ?? get();
	loaded.set(key, layer);
	layer.catch(() => loaded.delete(key));
	return layer;
};

/** Made by scripts/update-boundaries.ts. */
const boundaryLayer = async (file: string): Promise<L.Layer> =>
	L.geoJson(await fetchJSON<GeoJsonObject>(file), {
		style: { ...BOUNDARY_STYLE, fill: false },
		interactive: false,
	});

interface Choice {
	box: HTMLInputElement;
	message: HTMLElement;
	/** What the box shows now, which can change, as boundaries do. */
	source: () => [key: string, get: () => Promise<L.Layer>];
}

/** Ties a box to a layer. @returns a function to run when its source changes */
const bind = (map: L.Map, { box, message, source }: Choice) => {
	let shown: L.Layer | undefined;
	const refresh = async () => {
		shown?.remove();
		shown = undefined;
		if (!box.checked) return;
		const [key, get] = source();
		message.textContent = 'Loading';
		try {
			const layer = await load(key, get);
			message.textContent = '';
			// The files are large, so the choice may have changed since.
			if (box.checked && source()[0] === key) shown = layer.addTo(map);
		} catch (e) {
			console.warn(e);
			box.checked = false;
			box.dispatchEvent(new Event('change', { bubbles: true }));
			message.textContent = 'That did not load. Try again.';
		}
	};
	box.addEventListener('change', refresh);
	return refresh;
};

export const LAYER_BOXES = '#layers-menu input[type=checkbox]';
export const BOUNDARY_BOXES = '#boundaries input[type=checkbox]';

/** Says on a menu's button how many of its boxes are ticked. */
const count = (boxes: string, label: string) => {
	const all = [...document.querySelectorAll<HTMLInputElement>(boxes)];
	const refresh = () => {
		const on = all.filter(({ checked }) => checked).length;
		const element = query(label);
		element.textContent = on ? `${on} on` : 'none';
		element.classList.toggle('on', on > 0);
	};
	for (const box of all) box.addEventListener('change', refresh);
	refresh();
};

export const initLayers = (map: L.Map, network: NetworkLayer) => {
	initBaseLayers(map);

	const labels = query<HTMLInputElement>('#show-labels');
	labels.onchange = () => network.setLabels(labels.checked);
	const outlines = query<HTMLInputElement>('#show-outlines');
	outlines.onchange = () => network.setOutlines(outlines.checked);

	const message = query('#layers-message');
	bind(map, {
		box: query('#show-major-cities'),
		message,
		source: () => ['cities', majorCityLayer],
	});
	bind(map, {
		box: query('#show-counties'),
		message,
		source: () => ['counties', countyLayer],
	});

	const detail = query<HTMLSelectElement>('#boundary-detail');
	for (const box of document.querySelectorAll<HTMLInputElement>(
		BOUNDARY_BOXES
	)) {
		const refresh = bind(map, {
			box,
			message: query('#boundary-message'),
			source: () => {
				const file = `./data/boundaries/${box.value}-${detail.value}.json`;
				return [file, () => boundaryLayer(file)];
			},
		});
		detail.addEventListener('change', refresh);
	}

	count(LAYER_BOXES, '#layers-state');
	count(BOUNDARY_BOXES, '#boundaries-state');
};
