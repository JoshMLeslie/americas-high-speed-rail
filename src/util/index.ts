import type L from 'leaflet';

/** The first match for a selector the page always has. */
export const query = <T extends Element = HTMLElement>(selector: string): T => {
	const found = document.querySelector<T>(selector);
	if (!found) throw new ReferenceError(`nothing matches '${selector}'`);
	return found;
};

export const getBoundsForBox = (box: {
	getBounds(): L.LatLngBounds;
}): L.LatLng[] => {
	const bounds = box.getBounds();
	return [
		bounds.getNorthWest(),
		bounds.getNorthEast(),
		bounds.getSouthEast(),
		bounds.getSouthWest(),
	];
};

export const fetchJSON = async <T>(url: string | URL): Promise<T> => {
	const response = await fetch(url);
	if (!response.ok) throw new Error(`${response.status} from ${url}`);
	return response.json() as Promise<T>;
};
