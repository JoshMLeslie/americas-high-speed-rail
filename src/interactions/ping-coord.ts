import type L from 'leaflet';
import { extractCoordFrom } from '../mapping/extract-coord';
import pingMarker from '../mapping/ping-marker';
import { query } from '../util';

export default function initPingCoord(map: L.Map) {
	const input = query<HTMLInputElement>('#ping-coord');

	const ping = () => {
		if (!input.value) return;
		const latLng = extractCoordFrom(input.value);
		if (!latLng) {
			alert('bad input');
			return;
		}
		pingMarker(map, latLng);
		map.flyTo(latLng);
		input.value = '';
	};

	input.addEventListener('keydown', (e) => {
		if (e.code === 'Enter') ping();
	});
	query('#ping-coord-enter').onclick = ping;
	query('#ping-coord-clear').onclick = () => {
		input.value = '';
	};
}
