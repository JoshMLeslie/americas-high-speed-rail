'use strict';
/* global concaveman:readonly */

import { HIDE_CITY_LABELS, SHOW_CITY_LABELS } from '../const/index.js';

/*global L:readonly*/

/**
 * @param {L.LatLng} latLng
 * @returns {string}
 */
const latLngToCardinal = (latLng) => {
	const {lat, lng} = latLng;
	const NS = (lat > 0 ? 'N' : 'S') + lat.toString().replace('-', '');
	const EW = (lng > 0 ? 'E' : 'W') + lng.toString().replace('-', '');
	return [NS, EW];
};

/**
 *
 * @param {L.Map} map - optional, for drawing the 'name' tooltip
 * @param {[number, number]} coord
 * @param {string} name
 * @param {any} markerOpts
 * @returns
 */
export const drawMarker = (map, coord, name, markerOpts = {}) => {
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
		const nameTTip = L.tooltip(latLng, {content: name, direction: 'right'});
		document.addEventListener(SHOW_CITY_LABELS, () => {
			nameTTip.openOn(map);
		});
		document.addEventListener(HIDE_CITY_LABELS, () => {
			nameTTip.close();
		});
	}
	return marker;
};

/**
 *
 * @param {{distM?: number; distKm?: number;}} distance
 * @param {L.FeatureGroup} groupToBindTooltip
 * @param {'Section' | 'Corridor'} segmentType
 * @param {'left' | 'right'} direction
 * @returns number - km
 */
const drawRouteTooltip = (
	{distM = 0, distKm = 0},
	groupToBindTooltip,
	segmentType = 'Section',
	direction = 'left'
) => {
	if (!distM && !distKm) {
		throw ReferenceError('must provide a distance value, either meters or km');
	}
	const useDistKm = distKm || distM / 1000;
	const prettyDistKm = useDistKm
		.toFixed(2)
		.replace(/\B(?=(\d{3})+(?!\d))/g, ','); // pretty print
	const kmToMi = 0.6213712;
	const distMi = useDistKm * kmToMi;
	const prettyDistMi = distMi.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); // pretty print

	const tooltipContainer = document.createElement('div');

	const totalTooltip = document.createElement('pre');
	totalTooltip.innerText = `${segmentType}\n${prettyDistKm} km\n${prettyDistMi} mi`;
	totalTooltip.style.fontSize = '0.8rem';

	tooltipContainer.appendChild(totalTooltip);
	groupToBindTooltip.bindTooltip(tooltipContainer, {direction});

	return useDistKm;
};

export const drawPolyline = (map, coords, opts) => {
	if (coords.length < 2) return;

	const poly = L.polyline(coords, {opacity: 0.5, ...opts});
	const polyPadding = L.polyline(coords, {
		...opts,
		opacity: 0.2,
		weight: 10,
	});

	const distKm = drawRouteTooltip(
		{distM: map.distance(...coords)},
		polyPadding
	);

	return [poly, polyPadding, distKm];
};

/** These hold several countries each, so a stop's state is its country. */
const MULTI_COUNTRY_REGIONS = new Set(['Central America', 'South America']);
const countryOf = ({country, state}) =>
	MULTI_COUNTRY_REGIONS.has(country) ? state : country;

export const drawRoute = (map, route, coords) => {
	const lineGroup = L.featureGroup([]);
	const paddingGroup = L.featureGroup([]);
	const markerGroup = L.featureGroup([]);
	const allMarkers = new Set();
	let totalDistKm = 0;

	for (let aIdx = 0, bIdx = 1; bIdx < route.length; aIdx++, bIdx++) {
		const a = route[aIdx];
		const b = route[bIdx];

		const aCoord = coords[a.country][a.state][a.city];
		const bCoord = coords[b.country][b.state][b.city];

		if (!aCoord || !bCoord) {
			if (!aCoord) {
				console.warn('Coordinate missing', a);
			}
			if (!bCoord) {
				console.warn('Coordinate missing', b);
			}
			throw new ReferenceError('Coordinate missing');
		}

		const isInterNational = countryOf(a) !== countryOf(b);
		const isInterState = a.state !== b.state;

		let opts = {color: 'blue'};
		if (isInterNational) {
			opts = {
				color: 'orange',
				dashArray: 16,
			};
		} else if (isInterState) {
			opts = {
				color: 'green',
				dashArray: 4,
			};
		}

		// TODO - remove or implement
		if (a.weight && b.weight) {
			opts.weight = Math.min(a.weight, b.weight);
		}
		const [line, padding, distKm] = drawPolyline(map, [aCoord, bCoord], opts);
		totalDistKm += distKm;

		// TODO for route wiggling purposes: city.bypass ? ...
		const markers = [
			drawMarker(map, aCoord, a.city),
			drawMarker(map, bCoord, b.city),
		];
		allMarkers.add(aCoord);
		allMarkers.add(bCoord);

		lineGroup.addLayer(line);
		paddingGroup.addLayer(padding);
		markerGroup.addLayer(L.layerGroup(markers));
	}

	/** @type {L.featureGroup} */
	const routeGroup = L.featureGroup([lineGroup, paddingGroup, markerGroup]);

	drawRouteTooltip({distKm: totalDistKm}, routeGroup, 'Corridor', 'right');

	routeGroup.on('mouseover', () => {
		lineGroup.setStyle({opacity: 1});
		paddingGroup.setStyle({opacity: 0.4});
	});
	routeGroup.on('mouseout', () => {
		lineGroup.setStyle({opacity: 0.5});
		paddingGroup.setStyle({opacity: 0.2});
	});

	return [routeGroup, allMarkers];
};

/**
 * @param {Zone} zone
 * @param {COORDS} coords
 * @returns {[L.FeatureGroup, L.Polygon | null]} the routes, and their outline
 * if there are enough stops to draw one
 */
export const drawZone = (map, zone, coords) => {
	const zoneData = L.featureGroup();
	let allMarkers = new Set();
	for (const route of zone) {
		if (route.length === 1) {
			console.warn('Isolated node in route', ...route);
		} else {
			const [routeGroup, routeMarkers] = drawRoute(map, route, coords);
			allMarkers = allMarkers.union(routeMarkers);
			zoneData.addLayer(routeGroup);
		}
	}
	// TODO padding - complicated
	const points = Array.from(allMarkers);
	const zoneOutline =
		points.length < 3
			? null
			: L.polygon(concaveman(points, Infinity), {color: 'red'});
	return [zoneData, zoneOutline];
};
