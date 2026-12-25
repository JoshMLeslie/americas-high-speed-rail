import type { StopId } from './stops';

/** The six US zones, each with the states it covers. */
export const ZONES = {
	west: {
		name: 'Western seaboard',
		states: ['AZ', 'CA', 'NV', 'OR', 'WA'],
	},
	mountains: {
		name: 'Mountains',
		states: ['CO', 'ID', 'MT', 'NM', 'UT', 'WY'],
	},
	'central-north': {
		name: 'Central north',
		states: [
			'IA',
			'IL',
			'IN',
			'KS',
			'KY',
			'MI',
			'MN',
			'MO',
			'ND',
			'NE',
			'OH',
			'SD',
			'WI',
			'WV',
		],
	},
	'central-south': {
		name: 'Central south',
		states: ['AR', 'LA', 'OK', 'TX'],
	},
	northeast: {
		name: 'Northeast',
		states: [
			'CT',
			'DC',
			'DE',
			'MA',
			'MD',
			'ME',
			'NH',
			'NJ',
			'NY',
			'PA',
			'RI',
			'VT',
		],
	},
	southeast: {
		name: 'Southeast',
		states: ['AL', 'FL', 'GA', 'MS', 'NC', 'SC', 'TN', 'VA'],
	},
} as const satisfies Record<string, { name: string; states: string[] }>;

export type ZoneId = keyof typeof ZONES;

/** Stops that belong to a different zone from the rest of their state. */
export const ZONE_EXCEPTIONS: Partial<Record<StopId, ZoneId>> = {
	'us-pa-erie': 'central-north',
	'us-pa-pittsburgh': 'central-north',
};
