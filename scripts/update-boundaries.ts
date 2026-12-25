// Rebuilds the country and state boundaries in public/data/boundaries.
// Run with: npm run update-boundaries
//
// They come from Natural Earth, which is in the public domain. GADM, which
// this used before, does not allow its data to be republished.

import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FeatureCollection } from 'geojson';
import { iso31662 } from 'iso-3166';

const SOURCE =
	'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_admin_1_states_provinces.geojson';
const MAPSHAPER = 'mapshaper@0.8.30';
/** Bends smaller than this are dropped, in meters. */
const DETAIL_M = 400;

/** Countries by the box that shows them. */
const REGIONS: Record<string, string[]> = {
	canada: ['CA'],
	usa: ['US'],
	mexico: ['MX'],
	'central-america': ['GT', 'BZ', 'SV', 'HN', 'NI', 'CR', 'PA'],
	'south-america': [
		'AR',
		'BO',
		'BR',
		'CL',
		'CO',
		'EC',
		'GY',
		'PE',
		'PY',
		'SR',
		'UY',
		'VE',
	],
};
/** Renamed, as well as recoded, since Natural Earth recorded it. */
const RENAMED: Record<string, string> = {
	'GT-QZ': 'GT-09',
	'MX-DIF': 'MX-CMX',
};

const plain = (name: string) =>
	name
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase();
const codes = new Set(iso31662.map(({ code }) => code));
/** Today's code, by name where a country has recoded, as Guatemala has. */
const currentCode = (code: string, country: string, name: string): string => {
	if (codes.has(code)) return code;
	const found =
		RENAMED[code] ??
		iso31662.find(
			(each) => each.parent === country && plain(each.name) === plain(name)
		)?.code;
	if (!found) console.warn(`no current code for ${code}, ${name}`);
	return found ?? code;
};

const response = await fetch(SOURCE);
if (!response.ok) throw new Error(`${response.status} from ${SOURCE}`);
const { features } = (await response.json()) as FeatureCollection;

const wanted = features.flatMap(({ geometry, properties }) => {
	const country: string = properties?.iso_a2;
	const code: string = properties?.iso_3166_2;
	const region = Object.keys(REGIONS).find((key) =>
		REGIONS[key].includes(country)
	);
	// Nameless shapes are slivers, such as reefs.
	if (!region || !properties?.name) return [];
	return {
		type: 'Feature' as const,
		geometry,
		properties: {
			code: currentCode(code, country, properties.name),
			country,
			region,
		},
	};
});

// Splitting names its layers in the order the regions first appear.
const order = Object.keys(REGIONS);
wanted.sort(
	(a, b) =>
		order.indexOf(a.properties.region) - order.indexOf(b.properties.region)
);
const input = join(mkdtempSync(join(tmpdir(), 'boundaries-')), 'states.json');
writeFileSync(
	input,
	JSON.stringify({ type: 'FeatureCollection', features: wanted })
);

const folder = fileURLToPath(
	new URL('../public/data/boundaries/', import.meta.url)
);
const mapshaper = (...steps: string[]) =>
	execFileSync(
		'npx',
		[
			'--yes',
			MAPSHAPER,
			input,
			...['-simplify', `interval=${DETAIL_M}`, 'keep-shapes'],
			...steps,
		],
		{ stdio: 'inherit' }
	);
const save = (level: string) => [
	...['-split', 'region'],
	...['-drop', 'fields=region'],
	...['-rename-layers', order.map((key) => `${key}-${level}`).join()],
	...['-o', folder, 'format=geojson', 'precision=0.001', 'force'],
];
mapshaper(...save('state'));
mapshaper('-dissolve', 'country', 'copy-fields=region', ...save('country'));
