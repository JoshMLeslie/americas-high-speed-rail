import type { FeatureCollection } from 'geojson';
import L from 'leaflet';
import { fetchJSON } from '../util';

/**
 * Fewest people for each color, most first. One hue from light to dark, so
 * darker always means more (ColorBrewer's Purples).
 */
export const COUNTY_STEPS: { from: number; label: string; color: string }[] = [
	{ from: 1_000_000, label: '1M+', color: '#54278f' },
	{ from: 250_000, label: '250K+', color: '#756bb1' },
	{ from: 100_000, label: '100K+', color: '#9e9ac8' },
	{ from: 25_000, label: '25K+', color: '#cbc9e2' },
	{ from: 0, label: 'Under 25K', color: '#f2f0f7' },
];
export const COUNTY_OPACITY = 0.75;

const colorOf = (population: number): string =>
	(
		COUNTY_STEPS.find(({ from }) => population >= from) ??
		COUNTY_STEPS[COUNTY_STEPS.length - 1]
	).color;

/** Made by scripts/update-counties.ts. */
export const countyLayer = async (): Promise<L.Layer> =>
	L.geoJson(await fetchJSON<FeatureCollection>('./data/us-counties.json'), {
		style: (feature) => ({
			color: '#ffffff',
			weight: 0.5,
			fillColor: colorOf(feature?.properties?.population),
			fillOpacity: COUNTY_OPACITY,
		}),
		onEachFeature: ({ properties }, layer) => {
			const people = Number(properties?.population).toLocaleString('en-US');
			layer.bindPopup(`${properties?.name}: ${people}`);
		},
	});
