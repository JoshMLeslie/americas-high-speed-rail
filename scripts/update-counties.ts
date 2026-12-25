// Rebuilds public/data/us-counties.json, with the shape and population of
// every US county. Run with: npm run update-counties -- <folder>
//
// The folder needs these files:
// - cb_<year>_us_county_20m.zip, from
//   https://www2.census.gov/geo/tiger/GENZ<year>/shp/
// - co-est<year>-alldata.csv, from
//   https://www2.census.gov/programs-surveys/popest/datasets/ (counties/totals)

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Feature, MultiPolygon, Polygon } from 'geojson';
import { newest, readRows } from './csv';

const folder = process.argv[2];
if (!folder) throw new Error('usage: npm run update-counties -- <folder>');
const MAPSHAPER = 'mapshaper@0.8.30';
/** Puerto Rico and the islands come after the states, with no estimates here. */
const LAST_STATE = 56;

const estimates = newest(folder, /^co-est\d{4}-alldata\.csv$/);
const year = estimates.slice(6, 10);
const population = new Map(
	readRows(join(folder, estimates)).map((row) => [
		row.STATE + row.COUNTY,
		Number(row[`POPESTIMATE${year}`]),
	])
);

const converted = join(mkdtempSync(join(tmpdir(), 'counties-')), 'counties.json');
execFileSync(
	'npx',
	[
		'--yes',
		MAPSHAPER,
		join(folder, newest(folder, /^cb_\d{4}_us_county_20m\.zip$/)),
		...['-o', converted, 'format=geojson', 'precision=0.001'],
	],
	{ stdio: 'inherit' }
);
const { features }: {
	features: Feature<
		Polygon | MultiPolygon,
		{ GEOID: string; STATEFP: string; NAMELSAD: string; STUSPS: string }
	>[];
} = JSON.parse(readFileSync(converted, 'utf8'));

const counties = features
	.filter(({ properties }) => Number(properties.STATEFP) <= LAST_STATE)
	.map(({ geometry, properties: { GEOID, NAMELSAD, STUSPS } }) => {
		const people = population.get(GEOID);
		if (!people) throw new Error(`no population for ${GEOID}, ${NAMELSAD}`);
		return {
			type: 'Feature',
			geometry,
			properties: {
				fips: GEOID,
				name: `${NAMELSAD}, ${STUSPS}`,
				population: people,
			},
		};
	});
writeFileSync(
	new URL('../public/data/us-counties.json', import.meta.url),
	JSON.stringify({ type: 'FeatureCollection', features: counties })
);
console.log(`${counties.length} counties, ${year} estimates`);
