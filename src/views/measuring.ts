// Measures between two points, and reads out a point's coordinates.

import L from 'leaflet';
import { distance } from '../catalog';
import { query } from '../util';
import { closeMenus } from './menus';
import type { NetworkLayer } from './network-layer';

export const initMeasuring = (map: L.Map, network: NetworkLayer) => {
	const bar = query('#measure-bar');
	const message = query('#measure-message');
	const start = query('#measure');
	const restart = query('#measure-restart');
	const done = query('#measure-done');
	const drawing = L.layerGroup().addTo(map);
	let on = false;
	let points: L.LatLng[] = [];

	const refresh = () => {
		bar.hidden = !on;
		restart.hidden = !points.length;
		// The style sheet also lets clicks through every layer while this is on.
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
	const stop = () => {
		set(false);
		start.focus();
	};

	start.onclick = () => {
		closeMenus();
		map.closePopup();
		set(true);
		done.focus({ preventScroll: true });
	};
	restart.onclick = () => {
		set(true);
		done.focus({ preventScroll: true });
	};
	done.onclick = stop;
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

	return {
		dismiss: (): boolean => {
			if (!on) return false;
			stop();
			return true;
		},
	};
};
