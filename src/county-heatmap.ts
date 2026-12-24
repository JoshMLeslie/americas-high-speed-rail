import type { FeatureCollection } from 'geojson';
import L from 'leaflet';
import { fetchJSON } from './util';

/** The most people a county can have for each color, smallest first. */
const STEPS: [max: number, color: string][] = [
	[40008.2, '#c0392b'],
	[80008.4, '#e74c3c'],
	[120008.6, '#9b59b6'],
	[160008.8, '#8e44ad'],
	[200000, '#2980b9'],
	[2332669, '#3498db'],
	[4665338, '#1abc9c'],
	[6998007, '#16a085'],
	[9330676, '#27ae60'],
	[9663345, '#2ecc71'],
];
const NO_DATA = '#000000';

const getColor = (population: number | undefined): string =>
	population
		? (STEPS.find(([max]) => population <= max)?.[1] ?? NO_DATA)
		: NO_DATA;

const genCountyHeatmap = async (): Promise<L.GeoJSON> => {
	const counties = await fetchJSON<FeatureCollection>(
		'./data/us_county_data_pop.json'
	);
	return L.geoJson(counties, {
		style: (feature) => ({ color: getColor(feature?.properties?.population) }),
		onEachFeature: (feature, layer) => {
			layer.bindPopup(`${feature.properties?.population}`);
		},
	});
};

export default genCountyHeatmap;
