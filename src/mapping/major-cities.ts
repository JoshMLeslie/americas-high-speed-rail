import L from 'leaflet';
import { fetchJSON } from '../util';

interface City {
	city: string;
	state: string;
	census_2020: number;
	lat: number;
	lon: number;
}

export const CITY_STYLE = { color: '#ff0000', weight: 3, fillOpacity: 0.2 };

/** The largest US cities, grouped where they are close together. */
export const majorCityLayer = async (): Promise<L.Layer> => {
	const cities = await fetchJSON<City[]>(
		'./data/usa-most-pop-cities-2020.json'
	);
	const group = L.markerClusterGroup();
	for (const { city, state, census_2020, lat, lon } of cities) {
		const people = census_2020.toLocaleString('en-US');
		L.circleMarker([lat, lon], { ...CITY_STYLE, radius: 5 })
			.bindTooltip(`${city}, ${state}: ${people} in 2020`)
			.addTo(group);
	}
	return group;
};
