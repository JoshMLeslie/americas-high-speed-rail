export type Coord = [lat: number, lng: number];

export interface Stop {
	city: string;
	state: string;
	country: string;
}

/** Stops in the order a line visits them. */
export type Route = Stop[];
export type Zone = Route[];

/** Coordinates by state, then city. `_CENTER` is where to look for a state. */
export type States = Record<string, Record<string, Coord>>;
