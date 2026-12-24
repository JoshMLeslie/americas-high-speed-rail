import type { StopId } from './data/stops';

export type Coord = [lat: number, lng: number];

export interface Stop {
	name: string;
	lat: number;
	lng: number;
	/** ISO 3166-2, such as 'US-PA'. */
	subdivision: string;
}

/** The buttons that show lines. Six zones replace these. */
export type Region =
	| 'west'
	| 'great-lakes'
	| 'north-east'
	| 'south-east'
	| 'intercontinental';

export interface Line {
	id: string;
	region: Region;
	/** In the order the line visits them. */
	stops: StopId[];
}
