import './leaflet';
import L from 'leaflet';
import { lineById } from './catalog';
import {
	getState,
	isPhone,
	onChange,
	onPhoneChange,
	select,
	setView,
	VIEWS,
} from './state';
import { query } from './util';
import { initLineView } from './views/line-view';
import { initListView } from './views/list-view';
import { initKey } from './views/key';
import { initLayers } from './views/layers';
import { initLineCard } from './views/line-card';
import { initMeasuring } from './views/measuring';
import { dismissMenu, initMenus } from './views/menus';
import { NetworkLayer } from './views/network-layer';
import { initPlaces } from './views/places';
import { initZoneMenu } from './views/zone-menu';

/** The address names the selected line, so a link opens it. */
const lineInAddress = () =>
	lineById(decodeURIComponent(location.hash.slice(1)))?.id ?? null;

const showView = () => {
	const { view } = getState();
	document.body.dataset.view = view;
	for (const each of VIEWS) {
		query(`#view-${each}`).setAttribute('aria-pressed', String(each === view));
	}
};
for (const view of VIEWS) {
	query(`#view-${view}`).onclick = () => setView(view);
}
// Set before the map is made, so it measures the right space.
showView();
onChange(showView);
if (lineInAddress()) select(lineInAddress());

const map = L.map('map', {
	center: [21, -78],
	zoom: 3,
	minZoom: 2,
	maxZoom: 12,
	wasdKeyboard: true,
	loadingControl: true,
});
L.control.scale().addTo(map);
// Menus hang over the top of the map on desktop, and the card and sheets
// cover the bottom on phones.
const placeZoom = () =>
	map.zoomControl.setPosition(isPhone() ? 'topleft' : 'bottomleft');
onPhoneChange(placeZoom);
placeZoom();

// Panels first, so the map can see how much of it they cover.
initListView();
initZoneMenu();
initMenus();
initKey();
initLineCard();
const network = new NetworkLayer(map);
initLineView(map);
initLayers(map, network);
const places = initPlaces(map);
const measuring = initMeasuring(map, network);

onChange(({ selected }, before) => {
	if (selected === before.selected) return;
	const { pathname, search } = location;
	history.replaceState(null, '', selected ? `#${selected}` : pathname + search);
});
window.addEventListener('hashchange', () => select(lineInAddress()));

const help = query<HTMLDialogElement>('#help');
query('#help-button').onclick = () => help.showModal();
document.addEventListener('keydown', ({ key, target }) => {
	const typing =
		target instanceof HTMLInputElement || target instanceof HTMLSelectElement;
	if (key === '?' && !typing && !help.open) help.showModal();
	if (key !== 'Escape' || help.open) return;
	// One press closes one thing.
	if (dismissMenu() || places.dismiss() || measuring.dismiss()) return;
	if (getState().view !== 'line') select(null);
});
