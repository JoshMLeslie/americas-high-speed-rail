import type { StopId } from './data/stops';

export type Coord = [lat: number, lng: number];

export interface Stop {
	name: string;
	lat: number;
	lng: number;
	/** ISO 3166-2, such as 'US-PA'. */
	subdivision: string;
}

export interface Line {
	id: string;
	/** The one line in a zone that its others feed. */
	trunk?: true;
	/** In the order the line visits them. */
	stops: StopId[];
}
