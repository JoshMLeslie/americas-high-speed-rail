import type { Coord } from '../types';

export default {
	CANADA: [64.32, -96.0167],
	MEXICO: [22.4247, -100.5981],
	NA: [48.0998, -100.6144],
	NA_CENTRAL: [41.541, -111.7498],
	NA_G_LAKES: [45.2056, -83.9383],
	NA_NE: [41.7542, -74.784],
	NA_SE: [31.278, -83.6068],
	NA_WEST: [46.1664, -122.631],
	USA: [44.58207622, -103.461760283],
	AMERICAS: [21.4225, -78.1372],
	AMERICAS_ALT: [2.1089, -90.5161],
} satisfies Record<string, Coord>;
