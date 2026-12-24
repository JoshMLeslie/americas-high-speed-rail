import concaveman from 'concaveman';
import L from 'leaflet';
import { HIDE_CITY_LABELS, SHOW_CITY_LABELS } from '../const';
import { coordOf } from '../coords';
import type { Coord, Route, Stop, Zone } from '../types';

const latLngToCardinal = ({ lat, lng }: L.LatLng): [string, string] => [
	(lat > 0 ? 'N' : 'S') + Math.abs(lat),
	(lng > 0 ? 'E' : 'W') + Math.abs(lng),
];

/** @param map - pass one to give the marker a label that can be toggled */
export const drawMarker = (
	map: L.Map | null,
	coord: L.LatLngExpression,
	name: string,
	markerOpts: L.CircleMarkerOptions = {}
): L.CircleMarker => {
	const marker = L.circleMarker(coord, {
		radius: 5,
		color: '#333333',
		...markerOpts,
	});

	const latLng = L.latLng(coord);

	// Hover tooltip
	const elP = document.createElement('p');
	const [lat, lng] = latLngToCardinal(latLng);
	elP.innerText = `${name}\n${lat}\n${lng}`;
	marker.bindTooltip(elP);

	if (map && name) {
		// toggle tooltip, just name
		const nameTTip = L.tooltip(latLng, { content: name, direction: 'right' });
		document.addEventListener(SHOW_CITY_LABELS, () => {
			nameTTip.openOn(map);
		});
		document.addEventListener(HIDE_CITY_LABELS, () => {
			nameTTip.close();
		});
	}
	return marker;
};

const KM_TO_MI = 0.6213712;
/** Two decimals, with commas between thousands. */
const pretty = (value: number) =>
	value.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

const bindDistanceTooltip = (
	layer: L.Layer,
	km: number,
	segmentType: 'Section' | 'Corridor',
	direction: 'left' | 'right'
) => {
	const text = document.createElement('pre');
	text.innerText = `${segmentType}\n${pretty(km)} km\n${pretty(km * KM_TO_MI)} mi`;
	text.style.fontSize = '0.8rem';

	const container = document.createElement('div');
	container.appendChild(text);
	layer.bindTooltip(container, { direction });
};

/** These hold several countries each, so a stop's state is its country. */
const MULTI_COUNTRY_REGIONS = new Set(['Central America', 'South America']);
const countryOf = ({ country, state }: Stop) =>
	MULTI_COUNTRY_REGIONS.has(country) ? state : country;

const segmentStyle = (a: Stop, b: Stop): L.PolylineOptions => {
	if (countryOf(a) !== countryOf(b)) return { color: 'orange', dashArray: '16' };
	if (a.state !== b.state) return { color: 'green', dashArray: '4' };
	return { color: 'blue' };
};

const requireCoord = (stop: Stop): Coord => {
	const coord = coordOf(stop);
	if (!coord) {
		throw new ReferenceError(
			`Coordinate missing: ${stop.city}, ${stop.state}, ${stop.country}`
		);
	}
	return coord;
};

const drawRoute = (
	map: L.Map,
	route: Route
): { group: L.FeatureGroup; coords: Coord[] } => {
	const lineGroup = L.featureGroup([]);
	const paddingGroup = L.featureGroup([]);
	const markerGroup = L.featureGroup([]);
	const coords = route.map(requireCoord);
	let totalKm = 0;

	for (let i = 1; i < route.length; i++) {
		const [a, b] = [route[i - 1], route[i]];
		const ends = [coords[i - 1], coords[i]];
		const style = segmentStyle(a, b);

		// A wide, faint line under the thin one is easier to hover.
		const padding = L.polyline(ends, { ...style, opacity: 0.2, weight: 10 });
		const km = map.distance(ends[0], ends[1]) / 1000;
		bindDistanceTooltip(padding, km, 'Section', 'left');
		totalKm += km;

		lineGroup.addLayer(L.polyline(ends, { ...style, opacity: 0.5 }));
		paddingGroup.addLayer(padding);
		markerGroup.addLayer(
			L.layerGroup([
				drawMarker(map, ends[0], a.city),
				drawMarker(map, ends[1], b.city),
			])
		);
	}

	const group = L.featureGroup([lineGroup, paddingGroup, markerGroup]);
	bindDistanceTooltip(group, totalKm, 'Corridor', 'right');

	group.on('mouseover', () => {
		lineGroup.setStyle({ opacity: 1 });
		paddingGroup.setStyle({ opacity: 0.4 });
	});
	group.on('mouseout', () => {
		lineGroup.setStyle({ opacity: 0.5 });
		paddingGroup.setStyle({ opacity: 0.2 });
	});

	return { group, coords };
};

export interface DrawnZone {
	routes: L.FeatureGroup;
	/** Null when there are too few stops to draw around. */
	outline: L.Polygon | null;
}

export const drawZone = (map: L.Map, zone: Zone): DrawnZone => {
	const routes = L.featureGroup();
	const stops = new Set<Coord>();
	for (const route of zone) {
		const { group, coords } = drawRoute(map, route);
		routes.addLayer(group);
		for (const coord of coords) stops.add(coord);
	}
	// TODO padding - complicated
	const outline =
		stops.size < 3
			? null
			: L.polygon(concaveman([...stops], Infinity) as Coord[], {
					color: 'red',
				});
	return { routes, outline };
};
