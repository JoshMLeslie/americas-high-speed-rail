import type { Zone } from '../types';

const zone: Zone = [
	// Alaska - Canada
	[
		{state: 'Alaska', city: 'Anchorage', country: 'USA'},
		{state: 'Yukon', city: 'Whitehorse', country: 'Canada'},
		{state: 'British Columbia', city: 'Prince George', country: 'Canada'},
		{state: 'British Columbia', city: 'Vancouver', country: 'Canada'},
	],
	// Washington - Oregon
	[
		{state: 'Washington', city: 'Seattle', country: 'USA'},
		{state: 'Washington', city: 'Tacoma', country: 'USA'},
		{state: 'Washington', city: 'Olympia', country: 'USA'},
		{state: 'Oregon', city: 'Portland', country: 'USA'},
		{state: 'Oregon', city: 'Eugene', country: 'USA'},
	],
	[
		{state: 'Washington', city: 'Seattle', country: 'USA'},
		{state: 'British Columbia', city: 'Vancouver', country: 'Canada'},
	],
	// Mexico - California - Oregon
	[
		{state: 'Baja California', city: 'Tijuana', country: 'Mexico'},
		{state: 'California', city: 'San Diego', country: 'USA'},
		{state: 'California', city: 'Los Angeles', country: 'USA'},
		{state: 'California', city: 'San Jose', country: 'USA'},
		{state: 'California', city: 'San Francisco', country: 'USA'},
	],
	[
		{state: 'California', city: 'San Jose', country: 'USA'},
		{state: 'California', city: 'Oakland', country: 'USA'},
	],
	[
		{state: 'California', city: 'San Francisco', country: 'USA'},
		{state: 'California', city: 'Oakland', country: 'USA'},
		{state: 'California', city: 'Sacramento', country: 'USA'},
	],
	[
		{state: 'California', city: 'Sacramento', country: 'USA'},
		{state: 'Oregon', city: 'Eugene', country: 'USA'},
	],
];

export default zone;
