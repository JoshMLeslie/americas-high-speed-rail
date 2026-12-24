import type L from 'leaflet';
import { drawMarker } from './draw';

/** Shows a marker that fades out over four seconds. */
export default function pingMarker(
	map: L.Map,
	latLng: L.LatLngLiteral
): L.CircleMarker {
	const marker = drawMarker(null, latLng, 'PING').addTo(map);

	let opacity = 1;
	const fade = setInterval(() => {
		opacity -= 0.1;
		marker.setStyle({ opacity });
	}, 500);
	setTimeout(() => {
		marker.remove();
		clearInterval(fade);
	}, 4000);
	return marker;
}
