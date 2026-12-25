import type L from 'leaflet';
import { query } from './util';

const COUNTRIES = ['canada', 'usa', 'mexico'] as const;
type Country = (typeof COUNTRIES)[number];

/** 0 is the country, 1 its states, and 2 its towns. */
type Resolution = 0 | 1 | 2;

const zoomToResolution = (zoom: number): Resolution => {
	const max = Number(
		query<HTMLSelectElement>('#max-boundary-resolution').value
	);
	const wanted = zoom <= 3 ? 0 : zoom <= 5 ? 1 : 2;
	return Math.min(wanted, max) as Resolution;
};

/** @param load - fetches one country's boundaries */
export const setupBoundaryButtons = (
	map: L.Map,
	load: (country: Country, resolution: Resolution) => Promise<L.GeoJSON>
) => {
	const loaded = new Map<string, L.GeoJSON>();
	const showing = new Map<Country, Resolution>();

	const hide = (country: Country) => {
		loaded.get(`${country}-${showing.get(country)}`)?.remove();
		showing.delete(country);
	};

	const show = async (country: Country, resolution: Resolution) => {
		hide(country);
		showing.set(country, resolution);
		const key = `${country}-${resolution}`;
		try {
			const layer = loaded.get(key) ?? (await load(country, resolution));
			loaded.set(key, layer);
			// The files are large, so this may no longer be the one to show.
			if (showing.get(country) === resolution) layer.addTo(map);
		} catch (e) {
			console.warn(e);
			if (showing.get(country) === resolution) showing.delete(country);
		}
	};

	const matchZoom = () => {
		const resolution = zoomToResolution(map.getZoom());
		for (const [country, current] of [...showing]) {
			if (current !== resolution) void show(country, resolution);
		}
	};
	map.on('zoomend', matchZoom);
	query('#max-boundary-resolution').addEventListener('change', matchZoom);

	for (const country of COUNTRIES) {
		query(`#highlight-boundary-${country}`).onclick = () => {
			const resolution = zoomToResolution(map.getZoom());
			if (showing.get(country) === resolution) {
				hide(country);
			} else {
				void show(country, resolution);
			}
		};
	}
};
