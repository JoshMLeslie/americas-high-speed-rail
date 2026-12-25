import type { MultiPolygon, Polygon, Position } from 'geojson';
import type { Coord } from '../src/types';

const inRing = ([lat, lng]: Coord, ring: Position[]): boolean => {
	let inside = false;
	for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
		const [xi, yi] = ring[i];
		const [xj, yj] = ring[j];
		if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi)
			inside = !inside;
	}
	return inside;
};

/** Whether a point is inside a shape and outside its holes. */
export const contains = (
	geometry: Polygon | MultiPolygon,
	at: Coord
): boolean => {
	const polygons =
		geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
	return polygons.some(
		([outer, ...holes]) =>
			inRing(at, outer) && !holes.some((hole) => inRing(at, hole))
	);
};
