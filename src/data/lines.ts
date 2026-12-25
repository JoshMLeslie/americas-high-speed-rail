import type { Line } from '../types';

/** Every line, with its stops in order. */
export const LINES: Line[] = [
	// Western seaboard
	{
		id: 'seattle-san-diego',
		trunk: true,
		stops: [
			'us-wa-seattle',
			'us-wa-tacoma',
			'us-wa-olympia',
			'us-or-portland',
			'us-or-eugene',
			'us-ca-sacramento',
			'us-ca-merced',
			'us-ca-fresno',
			'us-ca-bakersfield',
			'us-ca-los-angeles',
			'us-ca-san-diego',
		],
	},
	{
		id: 'san-francisco-fresno',
		stops: [
			'us-ca-san-francisco',
			'us-ca-san-jose',
			'us-ca-fresno',
		],
	},
	{
		id: 'san-jose-oakland',
		stops: [
			'us-ca-san-jose',
			'us-ca-oakland',
		],
	},
	{
		id: 'san-francisco-sacramento',
		stops: [
			'us-ca-san-francisco',
			'us-ca-oakland',
			'us-ca-sacramento',
		],
	},
	{
		id: 'las-vegas-los-angeles',
		stops: [
			'us-nv-las-vegas',
			'us-ca-rancho-cucamonga',
			'us-ca-los-angeles',
		],
	},
	{
		id: 'phoenix-los-angeles',
		stops: [
			'us-az-phoenix',
			'us-ca-los-angeles',
		],
	},

	// Mountains
	{
		id: 'cheyenne-albuquerque',
		trunk: true,
		stops: [
			'us-wy-cheyenne',
			'us-co-denver',
			'us-co-colorado-springs',
			'us-nm-albuquerque',
		],
	},
	{
		id: 'boise-denver',
		stops: [
			'us-id-boise',
			'us-ut-salt-lake-city',
			'us-co-denver',
		],
	},
	{
		id: 'billings-cheyenne',
		stops: [
			'us-mt-billings',
			'us-wy-cheyenne',
		],
	},

	// Central north
	{
		id: 'minneapolis-pittsburgh',
		trunk: true,
		stops: [
			'us-mn-minneapolis',
			'us-mn-saint-paul',
			'us-wi-eau-claire',
			'us-wi-madison',
			'us-wi-milwaukee',
			'us-il-chicago',
			'us-in-gary',
			'us-in-south-bend',
			'us-oh-toledo',
			'us-oh-sandusky',
			'us-oh-cleveland',
			'us-oh-akron',
			'us-pa-pittsburgh',
		],
	},
	{
		id: 'eau-claire-milwaukee',
		stops: [
			'us-wi-eau-claire',
			'us-wi-wausau',
			'us-wi-green-bay',
			'us-wi-milwaukee',
		],
	},
	{
		id: 'chicago-madison',
		stops: [
			'us-il-chicago',
			'us-il-rockford',
			'us-wi-madison',
		],
	},
	{
		id: 'madison-des-moines',
		stops: [
			'us-wi-madison',
			'us-ia-cedar-rapids',
			'us-ia-des-moines',
		],
	},
	{
		id: 'omaha-chicago',
		stops: [
			'us-ne-omaha',
			'us-ia-des-moines',
			'us-ia-davenport',
			'us-il-chicago',
		],
	},
	{
		id: 'peoria-davenport',
		stops: [
			'us-il-peoria',
			'us-ia-davenport',
		],
	},
	{
		id: 'kansas-city-minneapolis',
		stops: [
			'us-mo-kansas-city',
			'us-ia-des-moines',
			'us-ia-mason-city',
			'us-mn-minneapolis',
		],
	},
	{
		id: 'minneapolis-fargo',
		stops: [
			'us-mn-minneapolis',
			'us-mn-saint-cloud',
			'us-nd-fargo',
		],
	},
	{
		id: 'fargo-duluth',
		stops: [
			'us-nd-fargo',
			'us-mn-duluth',
		],
	},
	{
		id: 'fargo-omaha',
		stops: [
			'us-nd-fargo',
			'us-sd-sioux-falls',
			'us-ne-omaha',
		],
	},
	{
		id: 'saint-louis-chicago',
		stops: [
			'us-mo-saint-louis',
			'us-il-springfield',
			'us-il-peoria',
			'us-il-chicago',
		],
	},
	{
		id: 'evansville-kansas-city',
		stops: [
			'us-in-evansville',
			'us-mo-saint-louis',
			'us-mo-columbia',
			'us-mo-kansas-city',
		],
	},
	{
		id: 'chicago-evansville',
		stops: [
			'us-il-chicago',
			'us-in-gary',
			'us-in-indianapolis',
			'us-in-evansville',
		],
	},
	{
		id: 'south-bend-indianapolis',
		stops: [
			'us-in-south-bend',
			'us-in-indianapolis',
		],
	},
	{
		id: 'indianapolis-springfield',
		stops: [
			'us-in-indianapolis',
			'us-il-champaign',
			'us-il-springfield',
		],
	},
	{
		id: 'indianapolis-cincinnati',
		stops: [
			'us-in-indianapolis',
			'us-oh-cincinnati',
		],
	},
	{
		id: 'cincinnati-cleveland',
		stops: [
			'us-oh-cincinnati',
			'us-oh-dayton',
			'us-oh-columbus',
			'us-oh-cleveland',
		],
	},
	{
		id: 'pittsburgh-indianapolis',
		stops: [
			'us-pa-pittsburgh',
			'us-wv-wheeling',
			'us-oh-cambridge',
			'us-oh-columbus',
			'us-oh-dayton',
			'us-in-indianapolis',
		],
	},
	{
		id: 'south-bend-dayton',
		stops: [
			'us-in-south-bend',
			'us-in-fort-wayne',
			'us-oh-lima',
			'us-oh-dayton',
		],
	},
	{
		id: 'detroit-fort-wayne',
		stops: [
			'us-mi-detroit',
			'us-oh-toledo',
			'us-in-fort-wayne',
		],
	},
	{
		id: 'toledo-columbus',
		stops: [
			'us-oh-toledo',
			'us-oh-marion',
			'us-oh-columbus',
		],
	},
	{
		id: 'akron-charleston',
		stops: [
			'us-oh-akron',
			'us-oh-cambridge',
			'us-wv-charleston',
		],
	},
	{
		id: 'lansing-south-bend',
		stops: [
			'us-mi-lansing',
			'us-in-south-bend',
		],
	},
	{
		id: 'cleveland-pittsburgh',
		stops: [
			'us-oh-cleveland',
			'us-pa-erie',
			'us-pa-pittsburgh',
		],
	},

	// Central south
	{
		id: 'oklahoma-city-san-antonio',
		trunk: true,
		stops: [
			'us-ok-oklahoma-city',
			'us-tx-fort-worth',
			'us-tx-dallas',
			'us-tx-austin',
			'us-tx-san-antonio',
		],
	},
	{
		id: 'dallas-houston',
		stops: [
			'us-tx-dallas',
			'us-tx-houston',
		],
	},
	{
		id: 'houston-san-antonio',
		stops: [
			'us-tx-houston',
			'us-tx-san-antonio',
		],
	},
	{
		id: 'new-orleans-houston',
		stops: [
			'us-la-new-orleans',
			'us-la-baton-rouge',
			'us-la-lafayette',
			'us-tx-beaumont',
			'us-tx-houston',
		],
	},
	{
		id: 'tulsa-oklahoma-city',
		stops: [
			'us-ok-tulsa',
			'us-ok-oklahoma-city',
		],
	},
	{
		id: 'little-rock-dallas',
		stops: [
			'us-ar-little-rock',
			'us-tx-texarkana',
			'us-tx-dallas',
		],
	},
	{
		id: 'little-rock-fayetteville',
		stops: [
			'us-ar-little-rock',
			'us-ar-fayetteville',
		],
	},
	{
		id: 'monroe-lafayette',
		stops: [
			'us-la-monroe',
			'us-la-alexandria',
			'us-la-lafayette',
		],
	},
	{
		id: 'little-rock-new-orleans',
		stops: [
			'us-ar-little-rock',
			'us-ms-jackson',
			'us-la-new-orleans',
		],
	},

	// Northeast
	{
		id: 'boston-washington',
		trunk: true,
		stops: [
			'us-ma-boston',
			'us-ri-providence',
			'us-ct-new-haven',
			'us-ct-bridgeport',
			'us-ct-stamford',
			'us-ny-new-york-city',
			'us-nj-newark',
			'us-nj-trenton',
			'us-pa-philadelphia',
			'us-de-wilmington',
			'us-de-newark',
			'us-md-baltimore',
			'us-dc-washington',
		],
	},
	{
		id: 'boston-albany',
		stops: [
			'us-ma-boston',
			'us-ma-worcester',
			'us-ma-springfield',
			'us-ny-albany',
		],
	},
	{
		id: 'springfield-new-haven',
		stops: [
			'us-ma-springfield',
			'us-ct-hartford',
			'us-ct-new-haven',
		],
	},
	{
		id: 'providence-hartford',
		stops: [
			'us-ri-providence',
			'us-ct-hartford',
		],
	},
	{
		id: 'boston-portland',
		stops: [
			'us-ma-boston',
			'us-nh-portsmouth',
			'us-me-portland',
		],
	},
	{
		id: 'boston-burlington',
		stops: [
			'us-ma-boston',
			'us-nh-manchester',
			'us-vt-burlington',
		],
	},
	{
		id: 'new-york-city-buffalo',
		stops: [
			'us-ny-new-york-city',
			'us-ny-albany',
			'us-ny-syracuse',
			'us-ny-rochester',
			'us-ny-buffalo',
		],
	},
	{
		id: 'philadelphia-syracuse',
		stops: [
			'us-pa-philadelphia',
			'us-pa-allentown',
			'us-pa-scranton',
			'us-ny-binghamton',
			'us-ny-syracuse',
		],
	},
	{
		id: 'scranton-baltimore',
		stops: [
			'us-pa-scranton',
			'us-pa-wilkes-barre',
			'us-pa-hazleton',
			'us-pa-harrisburg',
			'us-pa-york',
			'us-md-baltimore',
		],
	},
	{
		id: 'trenton-philadelphia',
		stops: [
			'us-nj-trenton',
			'us-nj-lakewood',
			'us-nj-atlantic-city',
			'us-pa-philadelphia',
		],
	},
	{
		id: 'harrisburg-philadelphia',
		stops: [
			'us-pa-harrisburg',
			'us-pa-philadelphia',
		],
	},

	// Southeast
	{
		id: 'richmond-miami',
		trunk: true,
		stops: [
			'us-va-richmond',
			'us-nc-raleigh',
			'us-nc-greensboro',
			'us-nc-concord',
			'us-nc-charlotte',
			'us-sc-greenville',
			'us-ga-atlanta',
			'us-ga-macon',
			'us-ga-valdosta',
			'us-fl-lake-city',
			'us-fl-jacksonville',
			'us-fl-palm-coast',
			'us-fl-orlando',
			'us-fl-palm-bay',
			'us-fl-port-st-lucie',
			'us-fl-west-palm-beach',
			'us-fl-fort-lauderdale',
			'us-fl-miami',
		],
	},
	{
		id: 'raleigh-jacksonville',
		stops: [
			'us-nc-raleigh',
			'us-nc-fayetteville',
			'us-sc-marion',
			'us-sc-charleston',
			'us-ga-savannah',
			'us-fl-jacksonville',
		],
	},
	{
		id: 'virginia-beach-bristol',
		stops: [
			'us-va-virginia-beach',
			'us-va-norfolk',
			'us-va-richmond',
			'us-va-roanoke',
			'us-tn-bristol',
		],
	},
	{
		id: 'roanoke-greensboro',
		stops: [
			'us-va-roanoke',
			'us-nc-greensboro',
		],
	},
	{
		id: 'charlotte-charleston',
		stops: [
			'us-nc-charlotte',
			'us-sc-columbia',
			'us-sc-charleston',
		],
	},
	{
		id: 'bristol-columbia',
		stops: [
			'us-tn-bristol',
			'us-nc-asheville',
			'us-sc-greenville',
			'us-sc-columbia',
		],
	},
	{
		id: 'wilmington-atlanta',
		stops: [
			'us-nc-wilmington',
			'us-sc-marion',
			'us-sc-florence',
			'us-sc-columbia',
			'us-ga-augusta',
			'us-ga-atlanta',
		],
	},
	{
		id: 'greensboro-memphis',
		stops: [
			'us-nc-greensboro',
			'us-nc-asheville',
			'us-tn-chattanooga',
			'us-al-huntsville',
			'us-ms-tupelo',
			'us-tn-memphis',
		],
	},
	{
		id: 'bristol-chattanooga',
		stops: [
			'us-tn-bristol',
			'us-tn-knoxville',
			'us-tn-chattanooga',
		],
	},
	{
		id: 'nashville-atlanta',
		stops: [
			'us-tn-nashville',
			'us-tn-murfreesboro',
			'us-tn-chattanooga',
			'us-ga-atlanta',
		],
	},
	{
		id: 'nashville-memphis',
		stops: [
			'us-tn-nashville',
			'us-tn-memphis',
		],
	},
	{
		id: 'murfreesboro-mobile',
		stops: [
			'us-tn-murfreesboro',
			'us-al-huntsville',
			'us-al-birmingham',
			'us-al-montgomery',
			'us-al-mobile',
		],
	},
	{
		id: 'tupelo-birmingham',
		stops: [
			'us-ms-tupelo',
			'us-al-birmingham',
		],
	},
	{
		id: 'atlanta-jackson',
		stops: [
			'us-ga-atlanta',
			'us-al-birmingham',
			'us-al-tuscaloosa',
			'us-ms-meridian',
			'us-ms-jackson',
		],
	},
	{
		id: 'meridian-hattiesburg',
		stops: [
			'us-ms-meridian',
			'us-ms-hattiesburg',
		],
	},
	{
		id: 'memphis-gulfport',
		stops: [
			'us-tn-memphis',
			'us-ms-jackson',
			'us-ms-hattiesburg',
			'us-ms-gulfport',
		],
	},
	{
		id: 'savannah-tallahassee',
		stops: [
			'us-ga-savannah',
			'us-ga-valdosta',
			'us-fl-tallahassee',
		],
	},
	{
		id: 'savannah-montgomery',
		stops: [
			'us-ga-savannah',
			'us-ga-macon',
			'us-ga-columbus',
			'us-al-montgomery',
		],
	},
	{
		id: 'lake-city-cape-coral',
		stops: [
			'us-fl-lake-city',
			'us-fl-gainesville',
			'us-fl-lakeland',
			'us-fl-cape-coral',
		],
	},
	{
		id: 'orlando-tampa',
		stops: [
			'us-fl-orlando',
			'us-fl-lakeland',
			'us-fl-tampa',
		],
	},

	// Joins between zones
	{
		id: 'washington-richmond',
		stops: [
			'us-dc-washington',
			'us-va-alexandria',
			'us-va-richmond',
		],
	},
	{
		id: 'harrisburg-pittsburgh',
		stops: [
			'us-pa-harrisburg',
			'us-pa-burnham',
			'us-pa-pittsburgh',
		],
	},
	{
		id: 'pittsburgh-washington',
		stops: [
			'us-pa-pittsburgh',
			'us-md-hagerstown',
			'us-dc-washington',
		],
	},
	{
		id: 'buffalo-erie',
		stops: [
			'us-ny-buffalo',
			'us-pa-erie',
		],
	},
	{
		id: 'indianapolis-nashville',
		stops: [
			'us-in-indianapolis',
			'us-ky-louisville',
			'us-tn-nashville',
		],
	},
	{
		id: 'evansville-nashville',
		stops: [
			'us-in-evansville',
			'us-tn-clarksville',
			'us-tn-nashville',
		],
	},
	{
		id: 'cincinnati-knoxville',
		stops: [
			'us-oh-cincinnati',
			'us-ky-lexington',
			'us-tn-knoxville',
		],
	},
	{
		id: 'louisville-roanoke',
		stops: [
			'us-ky-louisville',
			'us-ky-lexington',
			'us-wv-charleston',
			'us-va-roanoke',
		],
	},
	{
		id: 'charleston-charlotte',
		stops: [
			'us-wv-charleston',
			'us-nc-charlotte',
		],
	},
	{
		id: 'kansas-city-oklahoma-city',
		stops: [
			'us-mo-kansas-city',
			'us-ks-wichita',
			'us-ok-oklahoma-city',
		],
	},
	{
		id: 'fayetteville-kansas-city',
		stops: [
			'us-ar-fayetteville',
			'us-mo-kansas-city',
		],
	},
	{
		id: 'fayetteville-saint-louis',
		stops: [
			'us-ar-fayetteville',
			'us-mo-springfield',
			'us-mo-saint-louis',
		],
	},
	{
		id: 'new-orleans-lake-city',
		stops: [
			'us-la-new-orleans',
			'us-ms-gulfport',
			'us-al-mobile',
			'us-fl-tallahassee',
			'us-fl-lake-city',
		],
	},
	{
		id: 'jackson-dallas',
		stops: [
			'us-ms-jackson',
			'us-la-monroe',
			'us-la-shreveport',
			'us-tx-dallas',
		],
	},
	{
		id: 'memphis-little-rock',
		stops: [
			'us-tn-memphis',
			'us-ar-little-rock',
		],
	},
	{
		id: 'phoenix-san-antonio',
		stops: [
			'us-az-phoenix',
			'us-tx-el-paso',
			'us-tx-san-antonio',
		],
	},
	{
		id: 'phoenix-oklahoma-city',
		stops: [
			'us-az-phoenix',
			'us-nm-albuquerque',
			'us-ok-oklahoma-city',
		],
	},
	{
		id: 'salt-lake-city-las-vegas',
		stops: [
			'us-ut-salt-lake-city',
			'us-nv-las-vegas',
		],
	},
	{
		id: 'boise-portland',
		stops: [
			'us-id-boise',
			'us-or-portland',
		],
	},
	{
		id: 'denver-kansas-city',
		stops: [
			'us-co-denver',
			'us-ne-omaha',
			'us-mo-kansas-city',
		],
	},
	{
		id: 'billings-fargo',
		stops: [
			'us-mt-billings',
			'us-nd-fargo',
		],
	},
	{
		id: 'albuquerque-el-paso',
		stops: [
			'us-nm-albuquerque',
			'us-tx-el-paso',
		],
	},

	// Joins to other countries
	{
		id: 'seattle-anchorage',
		stops: [
			'us-wa-seattle',
			'ca-bc-vancouver',
			'ca-bc-prince-george',
			'ca-yt-whitehorse',
			'us-ak-anchorage',
		],
	},
	{
		id: 'san-diego-tijuana',
		stops: [
			'us-ca-san-diego',
			'mx-bcn-tijuana',
		],
	},
	{
		id: 'detroit-toronto',
		stops: [
			'us-mi-detroit',
			'ca-on-windsor',
			'ca-on-london',
			'ca-on-hamilton',
			'ca-on-toronto',
		],
	},
	{
		id: 'sault-ste-marie-detroit',
		stops: [
			'ca-on-sault-ste-marie',
			'us-mi-sault-ste-marie',
			'us-mi-mackinaw-city',
			'us-mi-petoskey',
			'us-mi-gaylord',
			'us-mi-mt-pleasant',
			'us-mi-lansing',
			'us-mi-detroit',
		],
	},
	{
		id: 'minneapolis-thunder-bay',
		stops: [
			'us-mn-minneapolis',
			'us-mn-duluth',
			'ca-on-thunder-bay',
		],
	},
	{
		id: 'winnipeg-fargo',
		stops: [
			'ca-mb-winnipeg',
			'us-nd-fargo',
		],
	},
	{
		id: 'buffalo-hamilton',
		stops: [
			'us-ny-buffalo',
			'ca-on-hamilton',
		],
	},
	{
		id: 'albany-montreal',
		stops: [
			'us-ny-albany',
			'us-vt-burlington',
			'ca-qc-montreal',
		],
	},
	{
		id: 'portland-woodstock',
		stops: [
			'us-me-portland',
			'us-me-bangor',
			'us-me-houlton',
			'ca-nb-woodstock',
		],
	},
	{
		id: 'portland-quebec-city',
		stops: [
			'us-me-portland',
			'us-me-jackman',
			'ca-qc-quebec-city',
		],
	},
	{
		id: 'portland-halifax',
		stops: [
			'us-me-portland',
			'ca-ns-halifax',
		],
	},
	{
		id: 'san-antonio-monterrey',
		stops: [
			'us-tx-san-antonio',
			'mx-nle-monterrey',
		],
	},
	{
		id: 'houston-monterrey',
		stops: [
			'us-tx-houston',
			'mx-nle-monterrey',
		],
	},

	// Outside the six zones
	{
		id: 'woodstock-montreal',
		stops: [
			'ca-nb-woodstock',
			'us-me-houlton',
			'us-me-jackman',
			'ca-qc-montreal',
		],
	},
	{
		id: 'montreal-sudbury',
		stops: [
			'ca-qc-montreal',
			'ca-on-ottawa',
			'ca-on-sudbury',
		],
	},
	{
		id: 'sudbury-toronto',
		stops: [
			'ca-on-sudbury',
			'ca-on-toronto',
		],
	},
	{
		id: 'quebec-city-saguenay',
		stops: [
			'ca-qc-quebec-city',
			'ca-qc-saguenay',
		],
	},
	{
		id: 'sudbury-sault-ste-marie',
		stops: [
			'ca-on-sudbury',
			'ca-on-sault-ste-marie',
		],
	},
	{
		id: 'tijuana-queretaro',
		stops: [
			'mx-bcn-tijuana',
			'mx-chh-chihuahua',
			'mx-nle-monterrey',
			'mx-que-queretaro',
		],
	},
	{
		id: 'queretaro-guadalajara',
		stops: [
			'mx-que-queretaro',
			'mx-jal-guadalajara',
		],
	},
	{
		id: 'vancouver-winnipeg',
		stops: [
			'ca-bc-vancouver',
			'ca-ab-calgary',
			'ca-mb-winnipeg',
		],
	},
	{
		id: 'toronto-halifax',
		stops: [
			'ca-on-toronto',
			'ca-on-ottawa',
			'ca-qc-montreal',
			'ca-qc-quebec-city',
			'ca-ns-halifax',
		],
	},
	{
		id: 'calgary-edmonton',
		stops: [
			'ca-ab-calgary',
			'ca-ab-edmonton',
		],
	},
	{
		id: 'mexico-city-toluca',
		stops: [
			'mx-cmx-mexico-city',
			'mx-mex-toluca',
		],
	},
	{
		id: 'queretaro-quetzaltenango',
		stops: [
			'mx-que-queretaro',
			'mx-cmx-mexico-city',
			'mx-pue-puebla',
			'gt-09-quetzaltenango',
		],
	},
	{
		id: 'cancun-quetzaltenango',
		stops: [
			'mx-roo-cancun',
			'mx-yuc-merida',
			'bz-bz-belize-city',
			'gt-09-quetzaltenango',
		],
	},
	{
		id: 'quetzaltenango-la-ceiba',
		stops: [
			'gt-09-quetzaltenango',
			'hn-cr-san-pedro-sula',
			'hn-at-la-ceiba',
		],
	},
	{
		id: 'quetzaltenango-tegucigalpa',
		stops: [
			'gt-09-quetzaltenango',
			'gt-03-antigua-guatemala',
			'gt-01-guatemala-city',
			'sv-sa-santa-ana',
			'sv-ss-san-salvador',
			'sv-sm-san-miguel',
			'hn-fm-tegucigalpa',
		],
	},
	{
		id: 'la-ceiba-san-jose',
		stops: [
			'hn-at-la-ceiba',
			'hn-fm-tegucigalpa',
			'ni-le-leon',
			'ni-mn-managua',
			'ni-gr-granada',
			'cr-a-alajuela',
			'cr-h-heredia',
			'cr-sj-san-jose',
		],
	},
	{
		id: 'san-jose-colon',
		stops: [
			'cr-sj-san-jose',
			'pa-4-david',
			'pa-8-panama-city',
			'pa-3-colon',
		],
	},
	{
		id: 'panama-city-brasilia',
		stops: [
			'pa-8-panama-city',
			'co-ant-medellin',
			'co-dc-bogota',
			'br-am-manaus',
			'br-df-brasilia',
		],
	},
	{
		id: 'cusco-salvador',
		stops: [
			'pe-cus-cusco',
			'br-df-brasilia',
			'br-ba-salvador',
		],
	},
	{
		id: 'brasilia-rio-de-janeiro',
		stops: [
			'br-df-brasilia',
			'br-sp-sao-paulo',
			'br-rj-rio-de-janeiro',
		],
	},
	{
		id: 'cordoba-sao-paulo',
		stops: [
			'ar-x-cordoba',
			'br-sp-sao-paulo',
		],
	},
	{
		id: 'valparaiso-buenos-aires',
		stops: [
			'cl-vs-valparaiso',
			'cl-rm-santiago',
			'ar-m-mendoza',
			'ar-x-cordoba',
			'ar-s-rosario',
			'ar-c-buenos-aires',
		],
	},
	{
		id: 'cartagena-concepcion',
		stops: [
			'co-bol-cartagena',
			'co-ant-medellin',
			'co-vac-cali',
			'pe-lal-trujillo',
			'pe-lma-lima',
			'pe-cus-cusco',
			'pe-are-arequipa',
			'cl-co-la-serena',
			'cl-vs-valparaiso',
			'cl-bi-concepcion',
		],
	},
];
