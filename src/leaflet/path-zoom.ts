// Turn the mouse wheel over a shape into 'zoom' events.
// Adapted from Leaflet's Map.ScrollWheelZoom.

import L from 'leaflet';

export type PathZoomEvent = L.LeafletEvent & { zoom: number };

const DEBOUNCE_MS = 40;
const WHEEL_PX_PER_ZOOM_LEVEL = 60;

const enableZoom = (path: L.Path, map: L.Map) => {
	let zoom = path.options.zoom ?? 0;
	let delta = 0;
	let startTime: number | null = null;
	let timer: number | undefined;

	const performZoom = () => {
		const from = zoom || map.getZoom();
		// A sigmoid keeps one gesture within four zoom levels.
		const scaled = Math.abs(delta / (WHEEL_PX_PER_ZOOM_LEVEL * 4));
		const levels = (4 * Math.log(2 / (1 + Math.exp(-scaled)))) / Math.LN2;
		const to = Math.max(0, from + (delta > 0 ? levels : -levels));

		delta = 0;
		startTime = null;
		if (to === from) return;

		zoom = to;
		path.fire('zoom', { zoom });
	};

	path.getElement()?.addEventListener(
		'wheel',
		(event) => {
			delta += L.DomEvent.getWheelDelta(event);
			startTime ??= Date.now();
			const left = Math.max(DEBOUNCE_MS - (Date.now() - startTime), 0);
			window.clearTimeout(timer);
			timer = window.setTimeout(performZoom, left);
			event.preventDefault();
			event.stopPropagation();
		},
		{ passive: false }
	);
};

L.Path.addInitHook(function (this: L.Path) {
	if (!this.options.zoomable) return;
	this.once('add', () => {
		enableZoom(this, (this as unknown as { _map: L.Map })._map);
	});
});
