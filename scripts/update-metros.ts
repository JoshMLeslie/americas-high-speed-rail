// Rebuilds src/data/metros.ts from the latest population estimates.
// Run with: npm run update-metros -- <folder>
//
// The folder needs these files, unzipped:
// - csa-est<year>-alldata.csv and cbsa-est<year>-alldata.csv, from
//   https://www2.census.gov/programs-surveys/popest/datasets/ (metro/totals)
// - 17100148.csv, from https://www150.statcan.gc.ca/n1/tbl/csv/17100148-eng.zip

import { createReadStream, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import type { Feature, MultiPolygon, Polygon } from 'geojson';
import { LINES } from '../src/data/lines';
import type { StopId } from '../src/data/stops';
import { coordOf, countryOf, stopOf } from '../src/network';
import { contains } from './geometry';

const folder = process.argv[2];
if (!folder) throw new Error('usage: npm run update-metros -- <folder>');

interface Metro {
	code: string;
	name: string;
	population: number;
}

/** Splits a CSV line, keeping commas inside quotes. */
const cells = (line: string): string[] =>
	[...line.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map(([, cell]) =>
		cell.replace(/^"|"$/g, '').replaceAll('""', '"')
	);

const readRows = (path: string): Record<string, string>[] => {
	const [head, ...lines] = readFileSync(path, 'latin1').trim().split(/\r?\n/);
	const names = cells(head);
	return lines.map((line) => {
		const values = cells(line);
		return Object.fromEntries(names.map((name, i) => [name, values[i]]));
	});
};

// United States: county to metropolitan area to combined area.
const fileLike = (pattern: RegExp) => {
	const found = readdirSync(folder)
		.filter((name) => pattern.test(name))
		.sort()
		.at(-1);
	if (!found) throw new Error(`no file like ${pattern} in ${folder}`);
	return found;
};
const csaFile = fileLike(/^csa-est\d{4}-alldata\.csv$/);
const usYear = csaFile.slice(7, 11);
const estimate = `POPESTIMATE${usYear}`;

const areas = new Map<string, Metro>();
const areaOfCounty = new Map<string, string>();
for (const row of readRows(join(folder, `cbsa-est${usYear}-alldata.csv`))) {
	if (row.STCOU) {
		areaOfCounty.set(row.STCOU.padStart(5, '0'), `cbsa-${row.CBSA}`);
	} else if (!row.MDIV) {
		areas.set(`cbsa-${row.CBSA}`, {
			code: `cbsa-${row.CBSA}`,
			name: row.NAME,
			population: Number(row[estimate]),
		});
	}
}
// A combined area is the wider of the two, so it wins where there is one.
const combinedOf = new Map<string, string>();
for (const row of readRows(join(folder, csaFile))) {
	const code = `csa-${row.CSA}`;
	if (!row.CBSA) {
		areas.set(code, { code, name: row.NAME, population: Number(row[estimate]) });
	} else if (!row.STCOU && !row.MDIV) {
		combinedOf.set(`cbsa-${row.CBSA}`, code);
	}
}

/**
 * Connecticut now reports by planning region, which the older county map
 * does not have.
 */
const CONNECTICUT: Partial<Record<StopId, string>> = {
	'us-ct-bridgeport': '09120',
	'us-ct-hartford': '09110',
	'us-ct-new-haven': '09170',
	'us-ct-stamford': '09190',
};
const { features: counties }: {
	features: Feature<
		Polygon | MultiPolygon,
		{ STATE: string; COUNTY: string }
	>[];
} = JSON.parse(
	readFileSync(
		new URL('../public/data/us_county_data_pop.json', import.meta.url),
		'utf8'
	)
);
const countyOf = (id: StopId): string | undefined => {
	if (CONNECTICUT[id]) return CONNECTICUT[id];
	const county = counties.find(({ geometry }) =>
		contains(geometry, coordOf(stopOf(id)))
	)?.properties;
	return county && county.STATE + county.COUNTY;
};

// Canada: matched by name, since the areas are named for their cities.
const canada: Metro[] = [];
let canadaYear = '';
const lines = createInterface({
	input: createReadStream(join(folder, '17100148.csv')),
});
for await (const line of lines) {
	if (!line.includes('"Total - gender","All ages"')) continue;
	const [year, place, dguid, , , , , , , , , value] = cells(line);
	const area = place.match(/^(.+) \((CMA|CA)\), ([^,]+)$/);
	if (!area) continue;
	if (year > canadaYear) {
		canadaYear = year;
		canada.length = 0;
	}
	canada.push({
		code: `${area[2].toLowerCase()}-${dguid.slice(-3)}`,
		name: `${area[1]}, ${area[3]}`,
		population: Number(value),
	});
}

const plain = (name: string) =>
	name
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/^Saint /, 'St. ')
		.replace(/ City$/, '');
const PROVINCES: Record<string, string> = {
	'CA-AB': 'Alberta',
	'CA-BC': 'British Columbia',
	'CA-MB': 'Manitoba',
	'CA-NB': 'New Brunswick',
	'CA-NS': 'Nova Scotia',
	'CA-ON': 'Ontario',
	'CA-QC': 'Quebec',
	'CA-YT': 'Yukon',
};

const metroOf = (id: StopId): Metro | undefined => {
	const stop = stopOf(id);
	if (countryOf(stop) === 'CA') {
		const province = PROVINCES[stop.subdivision];
		return canada.find(({ name }) => {
			const [cities, home] = plain(name).split(', ');
			return (
				home.split('/')[0] === province &&
				cities.replace('Greater ', '').split(' - ')[0] === plain(stop.name)
			);
		});
	}
	const area = areaOfCounty.get(countyOf(id) ?? '');
	return area ? areas.get(combinedOf.get(area) ?? area) : undefined;
};

const members = new Map<Metro, StopId[]>();
const without: StopId[] = [];
for (const id of new Set(LINES.flatMap(({ stops }) => stops))) {
	if (!['US', 'CA'].includes(countryOf(stopOf(id)))) continue;
	const metro = metroOf(id);
	if (metro) members.set(metro, [...(members.get(metro) ?? []), id]);
	else without.push(id);
}

/** The census names an area's largest city first, so the anchor is too. */
const anchorOf = ({ name }: Metro, ids: StopId[]): StopId => {
	const cities = plain(name).split(',')[0].split('-');
	const rank = (id: StopId) => {
		const at = cities.findIndex((city) => plain(city) === plain(stopOf(id).name));
		return at < 0 ? cities.length : at;
	};
	return [...ids].sort((a, b) => rank(a) - rank(b))[0];
};

const rows = [...members]
	.map(([metro, ids]) => ({ ...metro, anchor: anchorOf(metro, ids) }))
	.sort((a, b) => b.population - a.population);
writeFileSync(
	new URL('../src/data/metros.ts', import.meta.url),
	`// Made by scripts/update-metros.ts. Change that, not this.
// US Census Bureau, ${usYear} estimates: combined statistical areas, or
// metropolitan and micropolitan areas where there is no combined one.
// Statistics Canada, table 17-10-0148, ${canadaYear}: metropolitan areas and
// agglomerations, which are drawn more tightly than the US combined areas.

import type { StopId } from './stops';

export interface Metro {
	code: string;
	name: string;
	population: number;
	/** The one stop that stands for the whole metro. */
	anchor: StopId;
}

export const METROS: Metro[] = [
${rows
	.map(
		({ code, name, population, anchor }) =>
			`\t{\n\t\tcode: '${code}',\n\t\tname: ${JSON.stringify(name)},\n\t\tpopulation: ${population},\n\t\tanchor: '${anchor}',\n\t},`
	)
	.join('\n')}
];
`
);
console.log(`${rows.length} metros. No metro for: ${without.join(', ')}`);
for (const [metro, ids] of members) {
	if (ids.length > 1) {
		console.log(`${metro.name}: ${anchorOf(metro, ids)} for ${ids.join(', ')}`);
	}
}
