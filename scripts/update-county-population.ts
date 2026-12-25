// Fills in county populations from the Census estimates in data-csv.
// Run with: npm run add-census-pop

import { readFileSync, writeFileSync } from 'node:fs';
import type { FeatureCollection } from 'geojson';
import XLSX from 'xlsx';
import stateNames from './ansi-state-to-name';

const POPULATION_FILE = new URL(
	'../data-csv/co-est2023-pop.xlsx',
	import.meta.url
);
const COUNTIES_FILE = new URL(
	'../public/data/us_county_data_pop.json',
	import.meta.url
);

/** Rows before the first county, and citations after the last. */
const HEADER_ROWS = 4;
const FOOTER_ROWS = 6;

/** Population by state, then county. */
const readPopulation = (): Record<string, Record<string, number>> => {
	const { SheetNames, Sheets } = XLSX.read(readFileSync(POPULATION_FILE));
	const rows = XLSX.utils.sheet_to_json<Record<string, string | number>>(
		Sheets[SheetNames[0]]
	);

	const population: Record<string, Record<string, number>> = {};
	for (const row of rows.slice(HEADER_ROWS, -FOOTER_ROWS)) {
		const cells = Object.values(row);
		// '.Autauga County, Alabama'
		const place = String(cells[0]).slice(1);
		const comma = place.lastIndexOf(',');
		const state = place.slice(comma + 2);
		(population[state] ??= {})[place.slice(0, comma)] = Number(cells.at(-1));
	}
	return population;
};

const population = readPopulation();
const counties: FeatureCollection = JSON.parse(
	readFileSync(COUNTIES_FILE, 'utf8')
);
let filled = 0;
for (const { properties } of counties.features) {
	if (!properties) continue;
	const state = stateNames[Number(properties.STATE)];
	const match = Object.entries(population[state] ?? {}).find(([county]) =>
		county.toLowerCase().includes(properties.NAME.toLowerCase())
	);
	if (!match) continue;
	properties.population = match[1];
	filled++;
}

// Four decimals is about ten meters, finer than the map can show.
writeFileSync(
	COUNTIES_FILE,
	JSON.stringify(counties, (_, value) =>
		typeof value === 'number' ? Math.round(value * 1e4) / 1e4 : value
	)
);
console.log(`${filled} of ${counties.features.length} counties filled in`);
