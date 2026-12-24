import canada from './coords/canada';
import centralAmerica from './coords/central-america';
import mexico from './coords/mexico';
import southAmerica from './coords/south-america';
import usa from './coords/usa';
import type { Coord, States, Stop } from './types';

const COORDS: Record<string, States> = {
	Canada: canada,
	Mexico: mexico,
	USA: usa,
	'South America': southAmerica,
	'Central America': centralAmerica,
};

export const coordOf = ({ country, state, city }: Stop): Coord | undefined =>
	COORDS[country]?.[state]?.[city];

export default COORDS;
