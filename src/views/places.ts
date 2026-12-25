// One box that finds a place by name, or goes to a coordinate.

import L from 'leaflet';
import { readCoordinate } from '../mapping/read-coordinate';
import { searchPlaces } from '../mapping/nominatim';
import { isPhone } from '../state';
import { el, query } from '../util';
import { flyTo } from '../util/motion';
import { closeMenus } from './menus';

const FOUND_ZOOM = 8;

export const initPlaces = (map: L.Map) => {
	const pin = L.layerGroup().addTo(map);
	const remove = query('#pin-remove');
	const place = query<HTMLInputElement>('#place');
	const message = query('#place-message');
	const results = query('#place-results');

	/** @returns whether there was an answer to clear */
	const clearAnswer = (): boolean => {
		const had = Boolean(message.textContent || results.childElementCount);
		message.textContent = '';
		results.replaceChildren();
		return had;
	};

	const drop = (at: L.LatLngLiteral, name: string) => {
		clearAnswer();
		pin.clearLayers();
		const style = { color: '#222222', weight: 2, interactive: false };
		L.circleMarker(at, { ...style, radius: 11, fill: false }).addTo(pin);
		L.circleMarker(at, { ...style, radius: 3, fillOpacity: 1 }).addTo(pin);
		remove.hidden = false;
		remove.title = name;
		flyTo(map, at, FOUND_ZOOM);
		if (isPhone()) closeMenus();
	};
	remove.onclick = () => {
		pin.clearLayers();
		remove.hidden = true;
	};

	const search = async (text: string) => {
		message.textContent = 'Searching';
		try {
			const places = await searchPlaces(text);
			clearAnswer();
			if (!places.length) {
				message.textContent = `No match for “${text}”.`;
			} else if (places.length === 1) {
				drop(places[0], places[0].name);
			} else {
				results.append(
					...places.map((found) => {
						const button = el('button', { type: 'button' }, found.name);
						button.onclick = () => drop(found, found.name);
						return el('li', {}, button);
					})
				);
			}
		} catch (e) {
			console.warn(e);
			message.textContent = 'The search did not go through. Try again.';
		}
	};

	query('#place-form').addEventListener('submit', (event) => {
		event.preventDefault();
		clearAnswer();
		const text = place.value.trim();
		const at = readCoordinate(text);
		if (!text) {
			message.textContent =
				'Enter a place, or a coordinate such as 41.76, -72.67.';
		} else if (at === 'out of range') {
			message.textContent =
				'Latitude goes up to 90, and longitude up to 180.';
		} else if (at) drop(at, text);
		else void search(text);
	});
	place.addEventListener('input', clearAnswer);
	document.addEventListener('click', ({ target }) => {
		if (target instanceof Node && !query('#go').contains(target)) clearAnswer();
	});

	return { dismiss: clearAnswer };
};
