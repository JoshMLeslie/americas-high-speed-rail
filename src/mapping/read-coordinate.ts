import type { LatLngLiteral } from 'leaflet';

/**
 * Reads '41.76, -72.67', with or without decimals, the comma, or the space.
 * @returns null when the text is not a pair of numbers
 */
export const readCoordinate = (
	text: string
): LatLngLiteral | 'out of range' | null => {
	const match = text
		.trim()
		.match(/^(-?\d+(?:\.\d+)?)(?:\s*,\s*|\s+)(-?\d+(?:\.\d+)?)$/);
	if (!match) return null;
	const [lat, lng] = [Number(match[1]), Number(match[2])];
	return Math.abs(lat) > 90 || Math.abs(lng) > 180
		? 'out of range'
		: { lat, lng };
};
