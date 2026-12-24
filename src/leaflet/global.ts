import L from 'leaflet';

declare global {
	interface Window {
		L: typeof L;
	}
}

// markercluster and leaflet-loading add themselves to a global L.
window.L = L;
