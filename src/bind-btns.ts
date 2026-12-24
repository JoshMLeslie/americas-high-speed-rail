import type L from 'leaflet';
import CENTERS from './centers';
import { ZOOM_LEVEL } from './const';
import { LINES } from './data/lines';
import { drawRegion } from './draw-region';
import type { Coord, Region } from './types';
import { query } from './util';

/** Where to look for each region, and how close. */
const REGIONS: Record<Region, [center: Coord, zoom: number]> = {
	intercontinental: [CENTERS.AMERICAS, ZOOM_LEVEL.continent],
	west: [CENTERS.NA_WEST, ZOOM_LEVEL.region],
	'great-lakes': [CENTERS.NA_G_LAKES, ZOOM_LEVEL.tristate],
	'north-east': [CENTERS.NA_NE, ZOOM_LEVEL.tristate],
	'south-east': [CENTERS.NA_SE, ZOOM_LEVEL.tristate],
};

export const bindRegionButtonsToMap = (map: L.Map) => {
	for (const [region, [center, zoom]] of Object.entries(REGIONS)) {
		const lines = LINES.filter((line) => line.region === region);
		query(`.region-btn#${region}`).onclick = () => {
			drawRegion(map, region, center, { lines, zoom });
		};
	}
};

const COUNTRIES = ['canada', 'usa', 'mexico'] as const;
type Country = (typeof COUNTRIES)[number];

/** 0 is the country, 1 its states, and 2 its towns. */
type Resolution = 0 | 1 | 2;

const zoomToResolution = (zoom: number): Resolution => {
	const max = Number(
		query<HTMLSelectElement>('#max-boundary-resolution').value
	);
	const wanted = zoom <= 3 ? 0 : zoom <= 5 ? 1 : 2;
	return Math.min(wanted, max) as Resolution;
};

/** @param load - fetches one country's boundaries */
export const setupBoundaryButtons = (
	map: L.Map,
	load: (country: Country, resolution: Resolution) => Promise<L.GeoJSON>
) => {
	const loaded = new Map<string, L.GeoJSON>();
	const showing = new Map<Country, Resolution>();

	const hide = (country: Country) => {
		loaded.get(`${country}-${showing.get(country)}`)?.remove();
		showing.delete(country);
	};

	const show = async (country: Country, resolution: Resolution) => {
		hide(country);
		showing.set(country, resolution);
		const key = `${country}-${resolution}`;
		try {
			const layer = loaded.get(key) ?? (await load(country, resolution));
			loaded.set(key, layer);
			// The files are large, so this may no longer be the one to show.
			if (showing.get(country) === resolution) layer.addTo(map);
		} catch (e) {
			console.warn(e);
			if (showing.get(country) === resolution) showing.delete(country);
		}
	};

	const matchZoom = () => {
		const resolution = zoomToResolution(map.getZoom());
		for (const [country, current] of [...showing]) {
			if (current !== resolution) void show(country, resolution);
		}
	};
	map.on('zoomend', matchZoom);
	query('#max-boundary-resolution').addEventListener('change', matchZoom);

	for (const country of COUNTRIES) {
		query(`#highlight-boundary-${country}`).onclick = () => {
			const resolution = zoomToResolution(map.getZoom());
			if (showing.get(country) === resolution) {
				hide(country);
			} else {
				void show(country, resolution);
			}
		};
	}
};
