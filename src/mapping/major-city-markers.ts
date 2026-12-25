import L from 'leaflet';
import { fetchJSON } from '../util';

interface City {
	city: string;
	lat: number;
	lon: number;
}

/** Copies a line for the coordinate tables, using the clicked spot. */
const copyCityPosition =
	(map: L.Map, { city, lat, lon }: City) =>
	(e: L.LeafletMouseEvent) => {
		const clicked = map.layerPointToLatLng(e.layerPoint);

		// sanity check on layer conversion
		const useLat =
			clicked.lat.toFixed(1) === lat.toFixed(1) ? clicked.lat.toFixed(4) : lat;
		const useLon =
			clicked.lng.toFixed(1) === lon.toFixed(1) ? clicked.lng.toFixed(4) : lon;

		void navigator.clipboard.writeText(`'${city}': [${useLat},${useLon}],`);
	};

export default async function genMajorCityMarkers(
	map: L.Map
): Promise<L.MarkerClusterGroup> {
	const cities = await fetchJSON<City[]>(
		'./data/usa-most-pop-cities-2020.json'
	);
	const clusterGroup = L.markerClusterGroup();
	for (const city of cities) {
		const marker = L.circleMarker([city.lat, city.lon], {
			radius: 5,
			color: 'red',
		}).bindTooltip(city.city);
		marker.on('click', copyCityPosition(map, city));
		clusterGroup.addLayer(marker);
	}
	return clusterGroup;
}
