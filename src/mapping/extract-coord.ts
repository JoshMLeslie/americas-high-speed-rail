import type { LatLngLiteral } from 'leaflet';

/** Reads 'lat, lng' out of a string, or returns null if there is none. */
export const extractCoordFrom = (input: string): LatLngLiteral | null => {
	const match = input.match(/(-?\d+\.\d+)(?:,\s)(-?\d+\.\d+)/);
	return match
		? { lat: Number.parseFloat(match[1]), lng: Number.parseFloat(match[2]) }
		: null;
};
