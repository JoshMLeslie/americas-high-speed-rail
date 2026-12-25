import 'leaflet';

declare module 'leaflet' {
	interface MapOptions {
		/** Show a spinner while tiles load (leaflet-loading). */
		loadingControl?: boolean;
		/** Pan with W, A, S, and D (./wasd). */
		wasdKeyboard?: boolean;
	}
}
