import concaveman from 'concaveman';
import L from 'leaflet';
import { HIDE_CITY_LABELS, SHOW_CITY_LABELS } from '../const';
import type { StopId } from '../data/stops';
import { coordOf, countryOf, segmentsOf, stopOf } from '../network';
import type { Coord, Line, Stop } from '../types';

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

const segmentStyle = (a: Stop, b: Stop): L.PolylineOptions => {
	if (countryOf(a) !== countryOf(b)) return { color: 'orange', dashArray: '16' };
	if (a.subdivision !== b.subdivision) return { color: 'green', dashArray: '4' };
	return { color: 'blue' };
};

const drawLine = (map: L.Map, line: Line): L.FeatureGroup => {
	const lineGroup = L.featureGroup([]);
	const paddingGroup = L.featureGroup([]);
	const markerGroup = L.featureGroup([]);
	let totalKm = 0;

	for (const segment of segmentsOf(line)) {
		const [a, b] = segment.map(stopOf);
		const ends = [coordOf(a), coordOf(b)];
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
				drawMarker(map, ends[0], a.name),
				drawMarker(map, ends[1], b.name),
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

	return group;
};

export interface DrawnLines {
	routes: L.FeatureGroup;
	/** Null when there are too few stops to draw around. */
	outline: L.Polygon | null;
}

export const drawLines = (map: L.Map, lines: Line[]): DrawnLines => {
	const routes = L.featureGroup();
	const stops = new Set<StopId>();
	for (const line of lines) {
		routes.addLayer(drawLine(map, line));
		for (const stop of line.stops) stops.add(stop);
	}
	const coords = [...stops].map((id) => coordOf(stopOf(id)));
	// TODO padding - complicated
	const outline =
		coords.length < 3
			? null
			: L.polygon(concaveman(coords, Infinity) as Coord[], {
					color: 'red',
				});
	return { routes, outline };
};
