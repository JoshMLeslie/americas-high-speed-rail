// Everything about the map that is not a line: finding places, measuring,
// labels, boundaries, and base layers.

import type { GeoJsonObject } from 'geojson';
import L from 'leaflet';
import { distance } from '../catalog';
import genCountyHeatmap from '../county-heatmap';
import { extractCoordFrom } from '../mapping/extract-coord';
import genMajorCityMarkers from '../mapping/major-city-markers';
import { searchPlaces } from '../mapping/nominatim';
import { isPhone } from '../state';
import { el, fetchJSON, query } from '../util';
import { flyTo } from '../util/motion';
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

/** Made by scripts/update-boundaries.ts. */
const initBoundaries = (map: L.Map) => {
	const detail = query<HTMLSelectElement>('#boundary-detail');
	const loaded = new Map<string, Promise<L.GeoJSON>>();
	const load = (region: string) => {
		const file = `./data/boundaries/${region}-${detail.value}.json`;
		const layer =
			loaded.get(file) ??
			fetchJSON<GeoJsonObject>(file).then((data) =>
				L.geoJson(data, {
					style: { opacity: 0.5, weight: 2, fill: false },
					interactive: false,
				})
			);
		loaded.set(file, layer);
		layer.catch(() => loaded.delete(file));
		return layer;
	};

	const boxes = document.querySelectorAll<HTMLInputElement>(
		'#boundaries input[type=checkbox]'
	);
	const message = query('#boundary-message');
	for (const box of boxes) {
		let shown: L.GeoJSON | undefined;
		const refresh = async () => {
			const wanted = detail.value;
			shown?.remove();
			shown = undefined;
			if (!box.checked) return;
			message.textContent = 'Loading';
			try {
				const layer = await load(box.value);
				message.textContent = '';
				// The files are large, so the choice may have changed since.
				if (!box.checked || detail.value !== wanted) return;
				shown = layer.addTo(map);
			} catch (e) {
				console.warn(e);
				box.checked = false;
				message.textContent = 'The boundaries did not load. Try again.';
			}
		};
		box.addEventListener('change', refresh);
		detail.addEventListener('change', refresh);
	}
};

const initPlaces = (map: L.Map, close: () => void) => {
	const pin = L.layerGroup().addTo(map);
	const found = query('#pin');
	const foundName = query('#pin-name');

	const drop = (at: L.LatLngLiteral, name: string) => {
		pin.clearLayers();
		const style = { color: '#222222', weight: 2, interactive: false };
		L.circleMarker(at, { ...style, radius: 11, fill: false }).addTo(pin);
		L.circleMarker(at, { ...style, radius: 3, fillOpacity: 1 }).addTo(pin);
		foundName.textContent = name;
		found.hidden = false;
		flyTo(map, at, 8);
		if (isPhone()) close();
	};
	query('#pin-remove').onclick = () => {
		pin.clearLayers();
		found.hidden = true;
	};

	const place = query<HTMLInputElement>('#place');
	const placeMessage = query('#place-message');
	const placeResults = query('#place-results');
	query('#place-form').addEventListener('submit', async (event) => {
		event.preventDefault();
		placeResults.replaceChildren();
		if (!place.value.trim()) {
			placeMessage.textContent = 'Enter a place name.';
			return;
		}
		placeMessage.textContent = 'Searching';
		try {
			const places = await searchPlaces(place.value);
			placeMessage.textContent = places.length
				? ''
				: `No match for “${place.value.trim()}”.`;
			if (places.length === 1) {
				drop(places[0], places[0].name);
				return;
			}
			for (const result of places) {
				const button = el('button', { type: 'button' }, result.name);
				button.onclick = () => {
					placeResults.replaceChildren();
					drop(result, result.name);
				};
				placeResults.append(el('li', {}, button));
			}
		} catch (e) {
			console.warn(e);
			placeMessage.textContent = 'The search did not go through. Try again.';
		}
	});

	const coordinate = query<HTMLInputElement>('#coordinate');
	const coordinateMessage = query('#coordinate-message');
	query('#coordinate-form').addEventListener('submit', (event) => {
		event.preventDefault();
		const at = extractCoordFrom(coordinate.value);
		coordinateMessage.textContent = at
			? ''
			: 'Enter a latitude and a longitude, such as 41.76, -72.67.';
		if (at) drop(at, `${at.lat}, ${at.lng}`);
	});
};

const initMeasuring = (map: L.Map, network: NetworkLayer, close: () => void) => {
	const bar = query('#measure-bar');
	const message = query('#measure-message');
	const restart = query('#measure-restart');
	const drawing = L.layerGroup().addTo(map);
	let on = false;
	let points: L.LatLng[] = [];

	const refresh = () => {
		bar.hidden = !on;
		restart.hidden = !points.length;
		map.getContainer().classList.toggle('measuring', on);
		network.setClickable(!on);
		message.textContent =
			points.length === 2
				? distance(map.distance(points[0], points[1]) / 1000)
				: points.length
					? 'Pick the second point'
					: 'Pick the first point';
		drawing.clearLayers();
		const style = { color: '#222222', weight: 2, interactive: false };
		if (points.length === 2) {
			L.polyline(points, { ...style, dashArray: '6 4' }).addTo(drawing);
		}
		for (const point of points) {
			L.circleMarker(point, {
				...style,
				radius: 5,
				fillColor: '#ffffff',
				fillOpacity: 1,
			}).addTo(drawing);
		}
	};
	const set = (next: boolean) => {
		on = next;
		points = [];
		refresh();
	};
	const add = (point: L.LatLng) => {
		if (points.length === 2) points = [];
		points.push(point);
		refresh();
	};

	query('#measure').onclick = () => {
		close();
		set(true);
	};
	restart.onclick = () => set(true);
	query('#measure-done').onclick = () => set(false);
	map.on('click', ({ latlng }) => {
		if (on) add(latlng);
	});

	// Right click for the coordinates, with shortcuts for the rest.
	map.on('contextmenu', ({ latlng, originalEvent }) => {
		originalEvent.preventDefault();
		const { altKey, ctrlKey, shiftKey } = originalEvent;
		const point = shiftKey ? map.getCenter() : latlng;
		if (altKey) {
			on = true;
			add(point);
			return;
		}
		const content = `${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}`;
		if (ctrlKey) void navigator.clipboard.writeText(content);
		L.popup({ content }).setLatLng(point).openOn(map);
	});

	return { isOn: () => on, stop: () => set(false) };
};

/** Loads a layer the first time its box is ticked, then toggles it. */
const bindLayer = (
	map: L.Map,
	selector: string,
	load: () => Promise<L.Layer>
) => {
	const box = query<HTMLInputElement>(selector);
	let layer: Promise<L.Layer> | undefined;
	box.onchange = async () => {
		const loaded = await (layer ??= load());
		if (box.checked) loaded.addTo(map);
		else loaded.remove();
	};
};

export const initMapOptions = (map: L.Map, network: NetworkLayer) => {
	const panel = query('#options');
	const button = query('#options-button');
	const setOpen = (open: boolean) => {
		panel.hidden = !open;
		button.setAttribute('aria-expanded', String(open));
	};
	const close = () => setOpen(false);
	button.onclick = () => setOpen(Boolean(panel.hidden));
	query('#options-close').onclick = () => {
		close();
		button.focus();
	};

	initBaseLayers(map);
	initBoundaries(map);
	initPlaces(map, close);
	const measuring = initMeasuring(map, network, close);

	const labels = query<HTMLInputElement>('#show-labels');
	labels.onchange = () => network.setLabels(labels.checked);
	const outlines = query<HTMLInputElement>('#show-outlines');
	outlines.onchange = () => network.setOutlines(outlines.checked);
	bindLayer(map, '#show-major-cities', () => genMajorCityMarkers(map));
	bindLayer(map, '#show-county-heatmap', genCountyHeatmap);

	return {
		/** Closes whatever is open. @returns whether anything was */
		dismiss: (): boolean => {
			if (!panel.hidden) close();
			else if (measuring.isOn()) measuring.stop();
			else return false;
			return true;
		},
	};
};
