// Alon Levy's model of who rides and what they pay, on any network.
// https://pedestrianobservations.com/2020/02/13/metcalfes-law-for-high-speed-rail/

export interface Place {
	id: string;
	/** Millions of people. */
	population: number;
}

export interface Track {
	a: string;
	b: string;
	km: number;
}

/** Millions of trips a year between two metros. */
export const ridersBetween = (a: number, b: number, km: number): number =>
	(75_000 * a ** 0.8 * b ** 0.8) / Math.max(500, km) ** 2;

const FARE_PER_KM = 0.135;
const RUNNING_COST_PER_KM = 0.07;
const MOST_PROFIT = 50;

/**
 * US dollars per trip. Trains cost money over the whole path, but a detour
 * does not raise the fare.
 */
export const profitPerTrip = (fareKm: number, pathKm: number): number =>
	Math.max(
		0,
		Math.min(MOST_PROFIT, FARE_PER_KM * fareKm - RUNNING_COST_PER_KM * pathKm)
	);

type Neighbours = Map<string, { to: string; km: number }[]>;

export const neighboursOf = (tracks: Track[]): Neighbours => {
	const neighbours: Neighbours = new Map();
	const add = (from: string, to: string, km: number) => {
		const list = neighbours.get(from);
		if (list) list.push({ to, km });
		else neighbours.set(from, [{ to, km }]);
	};
	for (const { a, b, km } of tracks) {
		add(a, b, km);
		add(b, a, km);
	}
	return neighbours;
};

export interface Paths {
	km: Map<string, number>;
	/** The stop before each one on the way there. */
	before: Map<string, string>;
}

/** Shortest paths from one stop to every other. */
export const pathsFrom = (start: string, neighbours: Neighbours): Paths => {
	const km = new Map([[start, 0]]);
	const before = new Map<string, string>();
	const waiting = new Set([start]);
	while (waiting.size) {
		let next = '';
		let least = Infinity;
		for (const stop of waiting) {
			const away = km.get(stop) ?? Infinity;
			if (away < least) {
				least = away;
				next = stop;
			}
		}
		waiting.delete(next);
		for (const { to, km: step } of neighbours.get(next) ?? []) {
			if (least + step >= (km.get(to) ?? Infinity)) continue;
			km.set(to, least + step);
			before.set(to, next);
			waiting.add(to);
		}
	}
	return { km, before };
};

export interface Trips {
	a: string;
	b: string;
	pathKm: number;
	/** Millions a year. */
	riders: number;
	/** Millions of US dollars a year. */
	profit: number;
}

/**
 * Trips between every pair of metros the network joins, each pair once.
 * @param directKm - the fare distance, which is never more than the path
 */
export const tripsOn = (
	tracks: Track[],
	places: Place[],
	directKm: (a: string, b: string) => number
): Trips[] => {
	const neighbours = neighboursOf(tracks);
	return places.flatMap((from, i) => {
		const { km } = pathsFrom(from.id, neighbours);
		return places.slice(i + 1).flatMap((to) => {
			const pathKm = km.get(to.id);
			if (pathKm === undefined) return [];
			const riders = ridersBetween(from.population, to.population, pathKm);
			const fareKm = Math.min(pathKm, directKm(from.id, to.id));
			return {
				a: from.id,
				b: to.id,
				pathKm,
				riders,
				profit: riders * profitPerTrip(fareKm, pathKm),
			};
		});
	});
};
