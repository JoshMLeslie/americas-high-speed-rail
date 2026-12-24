import type L from 'leaflet';
import { HIDE_SOFT_REGION, SHOW_SOFT_REGION, ZOOM_LEVEL } from './const';
import { eHIDE_SOFT_REGION, eSHOW_SOFT_REGION } from './events';
import { type DrawnZone, drawZone } from './mapping/draw';
import type { Coord, Zone } from './types';
import { query } from './util';
import CENTERS from './zones/centers';

/** Drawn regions, by the id of their button or the name of their state. */
const hasDrawn: Record<string, DrawnZone & { shown: boolean }> = {};

const softRegionCheckbox = () =>
	query<HTMLInputElement>('#show-soft-regions');

export const initSoftRegionActors = (map: L.Map) => {
	document.addEventListener(SHOW_SOFT_REGION, ({ detail }) => {
		hasDrawn[detail].outline?.addTo(map);
	});
	document.addEventListener(HIDE_SOFT_REGION, ({ detail }) => {
		hasDrawn[detail].outline?.remove();
	});
	softRegionCheckbox().addEventListener('change', () => {
		const event = softRegionCheckbox().checked
			? eSHOW_SOFT_REGION
			: eHIDE_SOFT_REGION;
		for (const [region, { shown }] of Object.entries(hasDrawn)) {
			if (shown) document.dispatchEvent(event(region));
		}
	});
};

/** Shows a region, hides it, or flies back to it if the map has moved away. */
export const drawRegion = (
	map: L.Map,
	region: string,
	center: keyof typeof CENTERS | Coord,
	{ zone, zoom = ZOOM_LEVEL.country }: { zone: Zone; zoom?: number }
) => {
	const drawn = (hasDrawn[region] ??= { ...drawZone(map, zone), shown: false });
	const useCenter = typeof center === 'string' ? CENTERS[center] : center;
	const isCentered = map.getCenter().equals(useCenter, 2);

	if (drawn.shown && isCentered) {
		drawn.routes.remove();
		drawn.outline?.remove();
		drawn.shown = false;
		return;
	}
	if (!drawn.shown) {
		drawn.routes.addTo(map);
		if (softRegionCheckbox().checked) drawn.outline?.addTo(map);
		drawn.shown = true;
	}
	map.flyTo(useCenter, zoom, { duration: 0.5 });
};
