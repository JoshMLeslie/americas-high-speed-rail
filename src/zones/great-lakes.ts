import type { Zone } from '../types';

const GREAT_LAKES_STATES: Zone = [
	[
		{city: 'Sudbury', state: 'Ontario', country: 'Canada'},
		{city: 'Sault Ste. Marie', state: 'Ontario', country: 'Canada'},
	],
	[
		{city: 'Sault Ste. Marie', state: 'Ontario', country: 'Canada'},
		{city: 'Sault Ste. Marie', state: 'Michigan', country: 'USA'},
		{city: 'Mackinaw City', state: 'Michigan', country: 'USA'},
		{city: 'Petoskey', state: 'Michigan', country: 'USA'},
		{city: 'Gaylord', state: 'Michigan', country: 'USA'},
		{city: 'Mt. Pleasant', state: 'Michigan', country: 'USA'},
		{city: 'Lansing', state: 'Michigan', country: 'USA'},
		{city: 'Detroit', state: 'Michigan', country: 'USA'},
	],
	[
		{city: 'Toronto', state: 'Ontario', country: 'Canada'},
		{city: 'Hamilton', state: 'Ontario', country: 'Canada'},
		{city: 'London', state: 'Ontario', country: 'Canada'},
		{city: 'Windsor', state: 'Ontario', country: 'Canada'},
		{city: 'Detroit', state: 'Michigan', country: 'USA'},
	],
	[
		{city: 'Hamilton', state: 'Ontario', country: 'Canada'},
		{city: 'Buffalo', state: 'New York', country: 'USA'},
	],
	[
		{city: 'Buffalo', state: 'New York', country: 'USA'},
		{city: 'Erie', state: 'Pennsylvania', country: 'USA'},
		{city: 'Cleveland', state: 'Ohio', country: 'USA'},
		{city: 'Sandusky', state: 'Ohio', country: 'USA'},
		{city: 'Toledo', state: 'Ohio', country: 'USA'},
	],
	[
		{city: 'Detroit', state: 'Michigan', country: 'USA'},
		{city: 'Toledo', state: 'Ohio', country: 'USA'},
		{city: 'Fort Wayne', state: 'Indiana', country: 'USA'},
	],
	[
		{city: 'Toledo', state: 'Ohio', country: 'USA'},
		{city: 'Marion', state: 'Ohio', country: 'USA'},
		{city: 'Columbus', state: 'Ohio', country: 'USA'},
	],
	[
		{city: 'Cleveland', state: 'Ohio', country: 'USA'},
		{city: 'Akron', state: 'Ohio', country: 'USA'},
		{city: 'Cambridge', state: 'Ohio', country: 'USA'},
		{city: 'Charleston', state: 'West Virginia', country: 'USA'},
	],
	[
		{city: 'Pittsburgh', state: 'Pennsylvania', country: 'USA'},
		{city: 'Wheeling', state: 'West Virginia', country: 'USA'},
		{city: 'Cambridge', state: 'Ohio', country: 'USA'},
		{city: 'Columbus', state: 'Ohio', country: 'USA'},
		{city: 'Dayton', state: 'Ohio', country: 'USA'},
		{city: 'Indianapolis', state: 'Indiana', country: 'USA'},
	],
	[
		{city: 'South Bend', state: 'Indiana', country: 'USA'},
		{city: 'Fort Wayne', state: 'Indiana', country: 'USA'},
		{city: 'Lima', state: 'Ohio', country: 'USA'},
		{city: 'Dayton', state: 'Ohio', country: 'USA'},
		{city: 'Cincinnati', state: 'Ohio', country: 'USA'},
	],
	[
		{city: 'South Bend', state: 'Indiana', country: 'USA'},
		{city: 'Indianapolis', state: 'Indiana', country: 'USA'},
		{city: 'Louisville', state: 'Kentucky', country: 'USA'},
	],
	[
		{city: 'Lansing', state: 'Michigan', country: 'USA'},
		{city: 'South Bend', state: 'Indiana', country: 'USA'},
		{city: 'Gary', state: 'Indiana', country: 'USA'},
	],
	[
		{city: 'Chicago', state: 'Illinois', country: 'USA'},
		{city: 'Gary', state: 'Indiana', country: 'USA'},
		{city: 'Indianapolis', state: 'Indiana', country: 'USA'},
		{city: 'Evansville', state: 'Indiana', country: 'USA'},
		{city: 'Clarksville', state: 'Tennessee', country: 'USA'},
	],
	[
		{city: 'Indianapolis', state: 'Indiana', country: 'USA'},
		{city: 'Cincinnati', state: 'Ohio', country: 'USA'},
	],
	[
		{city: 'Cincinnati', state: 'Ohio', country: 'USA'},
		{city: 'Lexington', state: 'Kentucky', country: 'USA'},
		{city: 'Knoxville', state: 'Tennessee', country: 'USA'},
	],
	[
		{city: 'Louisville', state: 'Kentucky', country: 'USA'},
		{city: 'Lexington', state: 'Kentucky', country: 'USA'},
		{city: 'Charleston', state: 'West Virginia', country: 'USA'},
		{city: 'Roanoke', state: 'Virginia', country: 'USA'},
	],
	[
		{city: 'Fayetteville', state: 'Arkansas', country: 'USA'},
		{city: 'Kansas City', state: 'Missouri', country: 'USA'},
		{city: 'Des Moines', state: 'Iowa', country: 'USA'},
		{city: 'Mason City', state: 'Iowa', country: 'USA'},
		{city: 'Minneapolis', state: 'Minnesota', country: 'USA'},
	],
	[
		{city: 'Minneapolis', state: 'Minnesota', country: 'USA'},
		{city: 'Saint Paul', state: 'Minnesota', country: 'USA'},
		{city: 'Eau Claire', state: 'Wisconsin', country: 'USA'},
		{city: 'Wausau', state: 'Wisconsin', country: 'USA'},
		{city: 'Green Bay', state: 'Wisconsin', country: 'USA'},
	],
	[
		{city: 'Green Bay', state: 'Wisconsin', country: 'USA'},
		{city: 'Milwaukee', state: 'Wisconsin', country: 'USA'},
		{city: 'Chicago', state: 'Illinois', country: 'USA'},
	],
	[
		{city: 'Fayetteville', state: 'Arkansas', country: 'USA'},
		{city: 'Springfield', state: 'Missouri', country: 'USA'},
		{city: 'Saint Louis', state: 'Missouri', country: 'USA'},
		{city: 'Springfield', state: 'Illinois', country: 'USA'},
		{city: 'Peoria', state: 'Illinois', country: 'USA'},
		{city: 'Chicago', state: 'Illinois', country: 'USA'},
	],
	[
		{city: 'Des Moines', state: 'Iowa', country: 'USA'},
		{city: 'Davenport', state: 'Iowa', country: 'USA'},
		{city: 'Chicago', state: 'Illinois', country: 'USA'},
	],
	[
		{city: 'Chicago', state: 'Illinois', country: 'USA'},
		{city: 'Rockford', state: 'Illinois', country: 'USA'},
		{city: 'Madison', state: 'Wisconsin', country: 'USA'},
		{city: 'Eau Claire', state: 'Wisconsin', country: 'USA'},
	],
	[
		{city: 'Evansville', state: 'Indiana', country: 'USA'},
		{city: 'Saint Louis', state: 'Missouri', country: 'USA'},
		{city: 'Columbia', state: 'Missouri', country: 'USA'},
		{city: 'Kansas City', state: 'Missouri', country: 'USA'},
	],
	[
		{city: 'Peoria', state: 'Illinois', country: 'USA'},
		{city: 'Davenport', state: 'Iowa', country: 'USA'},
	],
	[
		{city: 'Indianapolis', state: 'Indiana', country: 'USA'},
		{city: 'Champaign', state: 'Illinois', country: 'USA'},
		{city: 'Springfield', state: 'Illinois', country: 'USA'},
	],
	[
		{city: 'Milwaukee', state: 'Wisconsin', country: 'USA'},
		{city: 'Madison', state: 'Wisconsin', country: 'USA'},
		{city: 'Cedar Rapids', state: 'Iowa', country: 'USA'},
		{city: 'Des Moines', state: 'Iowa', country: 'USA'},
	],
	[
		{city: 'Fargo', state: 'North Dakota', country: 'USA'},
		{city: 'Duluth', state: 'Minnesota', country: 'USA'},
	],
	[
		{city: 'Minneapolis', state: 'Minnesota', country: 'USA'},
		{city: 'Duluth', state: 'Minnesota', country: 'USA'},
		{city: 'Thunder Bay', state: 'Ontario', country: 'Canada'},
	],
	[
		{city: 'Minneapolis', state: 'Minnesota', country: 'USA'},
		{city: 'Saint Cloud', state: 'Minnesota', country: 'USA'},
		{city: 'Fargo', state: 'North Dakota', country: 'USA'},
	],
];

export default GREAT_LAKES_STATES;
