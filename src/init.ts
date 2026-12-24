import type { GeoJsonObject } from 'geojson';
import L from 'leaflet';
import { bindRegionButtonsToMap, setupBoundaryButtons } from './bind-btns';
import { INIT_ZOOM_LEVEL, ZOOM_LEVEL } from './const';
import abbreviatedStateNames from './const/abbreviated-state-names';
import abbreviatedStateToName from './const/abbreviated-state-to-name';
import COORDS from './coords';
import genCountyHeatmap from './county-heatmap';
import { drawRegion, initSoftRegionActors } from './draw-region';
import { eHIDE_CITY_LABELS, eSHOW_CITY_LABELS } from './events';
import initAddressLookup from './interactions/address-lookup';
import initPingCoord from './interactions/ping-coord';
import type { PathZoomEvent } from './leaflet/path-zoom';
import genMajorCityMarkers from './mapping/major-city-markers';
import { fetchJSON, getBoundsForBox, query } from './util';
import CENTERS from './zones/centers';
import ZONE_NE from './zones/north-east';

const resetMapHUDZoom = (mapHUD: L.Map) => {
	const { height, width } = mapHUD.getContainer().getBoundingClientRect();
	mapHUD.setZoom(height <= 300 || width <= 300 ? 1 : 2);
};

/** @returns the main map and the small overview map */
const initMaps = (): [L.Map, L.Map] => {
	const isProd = !/localhost|127.0.0.1/.test(location.href);
	document.body.classList.add(isProd ? 'prod' : 'dev');

	const map = L.map('map', {
		center: isProd ? CENTERS.AMERICAS : CENTERS.NA,
		zoom: isProd ? INIT_ZOOM_LEVEL : ZOOM_LEVEL.country,
		wasdKeyboard: true,
		loadingControl: true,
	});

	const mapHUD = L.map('hud-map', {
		keyboard: false,
		center: CENTERS.AMERICAS_ALT,
		zoom: 2,
		// NO ZOOM! ONLY LOOK!
		zoomControl: false,
		doubleClickZoom: false,
		dragging: false,
		boxZoom: false,
		scrollWheelZoom: false,
		touchZoom: false,
	});

	resetMapHUDZoom(mapHUD);

	L.control.scale().addTo(map);
	L.control.scale().addTo(mapHUD);

	return [map, mapHUD];
};

const initSupportDialog = () => {
	const dialog = query<HTMLDialogElement>('dialog#support-dialog');
	document.addEventListener('keydown', ({ key }) => {
		if (key === '?' && !dialog.open) dialog.showModal();
	});
	query('#support-dialog-open').onclick = () => dialog.showModal();
	query('#support-dialog-close').onclick = () => dialog.close();
	dialog.addEventListener('click', ({ ctrlKey }) => {
		if (ctrlKey) dialog.close();
	});

	const tabs = document.querySelectorAll<HTMLElement>(
		'#support-dialog_header_actions > *'
	);
	const contents = document.querySelectorAll<HTMLElement>(
		'.support-dialog-content'
	);
	for (const tab of tabs) {
		tab.onclick = () => {
			for (const other of tabs) other.classList.toggle('active', other === tab);
			for (const content of contents) {
				content.classList.toggle(
					'hidden',
					content.dataset.forTab !== tab.dataset.tab
				);
			}
		};
	}
};

/** data from https://gadm.org/download_country.html */
const initBoundaryButtons = (map: L.Map) => {
	setupBoundaryButtons(map, async (country, resolution) =>
		L.geoJson(
			await fetchJSON<GeoJsonObject>(
				`./data/${country}-state-bounds_${resolution}.json`
			),
			{ style: { opacity: 0.5, weight: 2, fill: false } }
		)
	);
};

/** Marks on the overview what the main map shows. Drag or scroll to move it. */
const initMapHUDViewbox = (map: L.Map, mapHUD: L.Map) => {
	const viewBox = L.rectangle(map.getBounds(), {
		draggable: true,
		zoomable: true,
		zoom: INIT_ZOOM_LEVEL,
	});
	const viewBoxBackground = L.polygon(
		[getBoundsForBox(mapHUD), getBoundsForBox(viewBox)],
		{ color: '#000000', className: 'no-click' }
	);
	viewBoxBackground.addTo(mapHUD);
	viewBox.addTo(mapHUD);

	viewBox.on('dragend', () => {
		map.setView(viewBox.getCenter());
	});
	viewBox.on('zoom', (e) => {
		map.setZoom((e as PathZoomEvent).zoom);
	});

	const drawViewBox = () => {
		const mapBounds = getBoundsForBox(map);
		viewBox.setLatLngs(mapBounds);
		viewBoxBackground.setLatLngs([getBoundsForBox(mapHUD), mapBounds]);
	};

	map.on('moveend', drawViewBox);
	map.on('zoomend', drawViewBox);

	mapHUD.on('resize', () => {
		resetMapHUDZoom(mapHUD);
		setTimeout(drawViewBox);
	});
};

/** Measures between two points, chosen one at a time. */
const initMeasurement = (map: L.Map) => {
	let points: L.CircleMarker[] = [];
	let line: L.Polyline | null = null;

	const clear = () => {
		line?.remove();
		line = null;
		for (const point of points) point.remove();
		points = [];
	};

	/** @returns what to tell the user */
	const addPoint = (latLng: L.LatLng): string => {
		if (points.length === 2) clear();
		points.push(L.circleMarker(latLng, { radius: 10 }).addTo(map));
		if (points.length < 2) return 'Select second point';

		const start = points[0].getLatLng();
		line = L.polyline([start, latLng], { color: 'red' }).addTo(map);
		const meters = latLng.distanceTo(start);
		return meters >= 10000
			? `Distance: ${(meters / 1000).toFixed(2)} km`
			: `Distance: ${meters.toFixed(2)} meters`;
	};

	return { addPoint, clear };
};

/** open LatLng popup on rightclick.
 * +shift => center of map / view
 * +alt => measure
 * +ctrl => copy latlng to clipboard
 */
const configContextMenu = (map: L.Map) => {
	const measurement = initMeasurement(map);
	map.on('click', measurement.clear);
	map.on('contextmenu', ({ latlng, originalEvent }) => {
		originalEvent.preventDefault();
		const { altKey, ctrlKey, shiftKey } = originalEvent;
		const useLatLng = shiftKey ? map.getCenter() : latlng;
		const content = altKey
			? measurement.addPoint(useLatLng)
			: `${useLatLng.lat.toFixed(4)}, ${useLatLng.lng.toFixed(4)}`;

		if (ctrlKey) {
			// the raw distance, or the point as '[lat, lng],'
			const copy = altKey ? content.match(/\d+\.\d+/)?.[0] : `[${content}],`;
			if (copy) void navigator.clipboard.writeText(copy);
		}
		L.popup({ content }).setLatLng(useLatLng).openOn(map);
	});
};

/** NB the names are used for UI, unfortunately */
const BASE_LAYERS: Record<string, [url: string, attribution: string]> = {
	'Map Tile': [
		'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
		'&copy; <a href="http://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>',
	],
	Topographic: [
		'https://opentopomap.org/{z}/{x}/{y}.png',
		'<a href="https://opentopomap.org">OpenTopoMap</a>, &copy; <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC-BY-SA</a>',
	],
};

/** Adds the base layers, with the overview following the main map's choice. */
const addBaseLayers = (map: L.Map, mapHUD: L.Map) => {
	const layers: Record<string, L.TileLayer> = {};
	/** The overview's copy of each layer on the main map. */
	const copies = new Map<L.Layer, L.TileLayer>();
	for (const [name, [url, attribution]] of Object.entries(BASE_LAYERS)) {
		const tiles = () => L.tileLayer(url, { attribution, maxZoom: 10 });
		layers[name] = tiles();
		copies.set(layers[name], tiles());
	}

	map.on('layerremove', ({ layer }) => {
		copies.get(layer)?.remove();
	});
	map.on('layeradd', ({ layer }) => {
		copies.get(layer)?.addTo(mapHUD);
	});
	layers['Map Tile'].addTo(map);
	L.control.layers(layers).addTo(map);
};

const bindCityLabelEvents = () => {
	query('#show-city-labels').onclick = () => {
		document.dispatchEvent(eSHOW_CITY_LABELS);
	};
	query('#hide-city-labels').onclick = () => {
		document.dispatchEvent(eHIDE_CITY_LABELS);
	};
};

/** Loads a layer the first time its button is pressed, then toggles it. */
const bindLayerToggle = (
	map: L.Map,
	selector: string,
	load: () => Promise<L.Layer>
) => {
	let layer: Promise<L.Layer> | undefined;
	query(selector).onclick = async () => {
		const loaded = await (layer ??= load());
		if (map.hasLayer(loaded)) {
			map.removeLayer(loaded);
		} else {
			map.addLayer(loaded);
		}
	};
};

const initStateRoutes = (map: L.Map) => {
	const stateSelector = query<HTMLSelectElement>('#state-route-selector');
	for (const name of abbreviatedStateNames) {
		stateSelector.add(new Option(name, name));
	}
	stateSelector.value = 'PA';

	query('#state-route-show').onclick = () => {
		const abbreviation = stateSelector.value;
		if (!['CT', 'PA', 'NY'].includes(abbreviation)) {
			alert(`todo: specific route for: USA,${abbreviation}`);
			return;
		}
		const state = abbreviatedStateToName[abbreviation];
		drawRegion(map, state, COORDS.USA[state]._CENTER, {
			zone: ZONE_NE.filter((route) => route.some((stop) => stop.state === state)),
		});
	};
};

const bindHomeIcon = () => {
	query('#home-icon').onclick = () => {
		window.location.href = './index.html';
	};
};

/** @returns the main map and the small overview map */
export default function init(): [L.Map, L.Map] {
	const [map, mapHUD] = initMaps();
	initMapHUDViewbox(map, mapHUD);
	addBaseLayers(map, mapHUD);
	configContextMenu(map);

	bindCityLabelEvents();
	bindHomeIcon();
	bindRegionButtonsToMap(map);
	bindLayerToggle(map, '#county-heatmap', genCountyHeatmap);
	bindLayerToggle(map, '#highest-pop-cities', () => genMajorCityMarkers(map));
	initAddressLookup(map);
	initBoundaryButtons(map);
	initPingCoord(map);
	initSoftRegionActors(map);
	initStateRoutes(map);
	initSupportDialog();

	return [map, mapHUD];
}
