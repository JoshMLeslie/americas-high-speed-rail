import type { StopId } from './stops';

export type Status = 'operating' | 'construction' | 'planned';

/** Trains have to reach 200 km/h, now or once built, on part of a segment. */
export const STATUSES: Record<Status, string> = {
	operating: 'Operating',
	construction: 'Under construction',
	planned: 'Planned',
};

export interface Project {
	name: string;
	/**
	 * Planned means a government is paying for the work, or has authorized
	 * someone to do it. Everything on no project is only proposed.
	 */
	status: Status;
	note: string;
	/** The operator or a government, never a news report. */
	source: string;
	/** When the source was dated, or read if it has no date. */
	asOf: string;
	/** The stops it links, in order. Each has to be a segment on the map. */
	stops: StopId[];
}

const LAO = 'https://lao.ca.gov/handouts/transportation';

export const PROJECTS: Project[] = [
	{
		name: 'Acela',
		status: 'operating',
		note: 'Amtrak trains reach 160 mph on parts of the route.',
		source:
			'https://media.amtrak.com/wp-content/uploads/2025/08/Amtrak-NextGen-Acela-Fleet-Fact-Sheet.pdf',
		asOf: '2025-08',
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
		name: 'Brightline Florida',
		status: 'operating',
		note: 'Trains reach 125 mph between Orlando and Cocoa. They also run to Miami, but on slower track shared with freight.',
		source:
			'https://fdotwww.blob.core.windows.net/sitefinity/docs/default-source/rail/plans/rail/rail-system-plan-2023/rsp-october-version/appendix-c---profile-of-florida-s-passenger-rail-network_ada-(oct).pdf',
		asOf: '2023-11',
		stops: ['us-fl-orlando', 'us-fl-palm-bay'],
	},
	{
		name: 'California High-Speed Rail, Merced to Bakersfield',
		status: 'construction',
		note: 'Work is under way from Madera to Shafter, 119 miles of it. The target for the whole segment is 2032.',
		source: `${LAO}/2026/Oversight-of-the-CA-High-Speed-Rail-Project-030226.pdf`,
		asOf: '2026-03',
		stops: ['us-ca-merced', 'us-ca-fresno', 'us-ca-bakersfield'],
	},
	{
		name: 'California High-Speed Rail, San Francisco to the Central Valley',
		status: 'planned',
		note: 'Part of Phase I, with no funding identified beyond Merced to Bakersfield.',
		source: `${LAO}/2024/High-Speed-Rail-Business-Plan-031224.pdf`,
		asOf: '2024-03',
		stops: ['us-ca-san-francisco', 'us-ca-san-jose', 'us-ca-fresno'],
	},
	{
		name: 'California High-Speed Rail, Bakersfield to Los Angeles',
		status: 'planned',
		note: 'Part of Phase I, with no funding identified beyond Merced to Bakersfield.',
		source: `${LAO}/2024/High-Speed-Rail-Business-Plan-031224.pdf`,
		asOf: '2024-03',
		stops: ['us-ca-bakersfield', 'us-ca-los-angeles'],
	},
	{
		name: 'Brightline West',
		status: 'construction',
		note: 'The company says it is building the line, but gives no opening date.',
		source: 'https://www.brightlinewest.com/construction',
		asOf: '2026-12',
		stops: ['us-nv-las-vegas', 'us-ca-rancho-cucamonga'],
	},
	{
		name: 'Alto',
		status: 'planned',
		note: 'Construction between Ottawa and Montreal is expected to start in 2029 or 2030.',
		source: 'https://www.altotrain.ca/en/frequently-asked-questions',
		asOf: '2026-12',
		stops: [
			'ca-on-toronto',
			'ca-on-ottawa',
			'ca-qc-montreal',
			'ca-qc-quebec-city',
		],
	},
	{
		name: 'Cascadia High-Speed Rail',
		status: 'planned',
		note: 'In the very early planning stages, with no route chosen.',
		source:
			'https://wsdot.wa.gov/construction-planning/major-projects/cascadia-high-speed-rail-and-i-5-program',
		asOf: '2026-12',
		stops: [
			'us-or-portland',
			'us-wa-olympia',
			'us-wa-tacoma',
			'us-wa-seattle',
			'ca-bc-vancouver',
		],
	},
	{
		name: 'TAV Rio de Janeiro to São Paulo',
		status: 'planned',
		note: 'TAV Brasil was authorized to build it in 2023. The government is working on studies and financing.',
		source:
			'https://www.gov.br/transportes/pt-br/assuntos/noticias/2026/12/projeto-do-trem-bala-rio-sao-paulo-avanca-sob-coordenacao-do-ministerio-dos-transportes',
		asOf: '2026-12',
		stops: ['br-rj-rio-de-janeiro', 'br-sp-sao-paulo'],
	},
];
