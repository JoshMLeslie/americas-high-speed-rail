import type { LatLngLiteral } from 'leaflet';
import { fetchJSON } from '../util';

const SEARCH_URL = 'https://nominatim.openstreetmap.org/search';

export interface Place extends LatLngLiteral {
	name: string;
}

/** Looks up a place by name with OpenStreetMap's search. */
export const searchPlaces = async (search: string): Promise<Place[]> => {
	const url = new URL(SEARCH_URL);
	url.searchParams.set('q', search);
	url.searchParams.set('format', 'json');

	const results =
		await fetchJSON<{ lat: string; lon: string; display_name: string }[]>(url);
	return results.map(({ lat, lon, display_name }) => ({
		lat: Number(lat),
		lng: Number(lon),
		name: display_name,
	}));
};
