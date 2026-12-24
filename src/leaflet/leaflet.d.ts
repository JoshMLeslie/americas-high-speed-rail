import 'leaflet';

declare module 'leaflet' {
	interface MapOptions {
		/** Show a spinner while tiles load (leaflet-loading). */
		loadingControl?: boolean;
		/** Pan with W, A, S, and D (./wasd). */
		wasdKeyboard?: boolean;
	}

	interface PathOptions {
		/** Move the shape by dragging it (./path-drag). */
		draggable?: boolean;
		/** Report wheel zooming over the shape (./path-zoom). */
		zoomable?: boolean;
		/** Where a zoomable shape starts. */
		zoom?: number;
	}
}
