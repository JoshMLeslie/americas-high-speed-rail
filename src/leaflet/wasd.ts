// Pan with W, A, S, and D, alongside Leaflet's own arrow keys.
// Adapted from Leaflet's Map.Keyboard, which already focuses the map on click
// and fires the 'focus' and 'blur' events used here.

import L from 'leaflet';

const DIRECTIONS: Record<string, L.PointTuple> = {
	KeyW: [0, -1],
	KeyA: [-1, 0],
	KeyS: [0, 1],
	KeyD: [1, 0],
};

/** Leaflet leaves its running pan animation out of its types. */
interface MapInternals {
	_panAnim?: { _inProgress?: boolean };
}

L.Map.addInitHook(function (this: L.Map) {
	if (!this.options.wasdKeyboard) return;

	const onKeyDown = (event: KeyboardEvent) => {
		if (event.altKey || event.ctrlKey || event.metaKey) return;
		const direction = DIRECTIONS[event.code];
		if (!direction) return;

		if (!(this as unknown as MapInternals)._panAnim?._inProgress) {
			const distance = this.options.keyboardPanDelta ?? 80;
			this.panBy(
				L.point(direction).multiplyBy(distance * (event.shiftKey ? 3 : 1))
			);
		}
		L.DomEvent.stop(event);
	};

	this.on('focus', () => document.addEventListener('keydown', onKeyDown));
	this.on('blur', () => document.removeEventListener('keydown', onKeyDown));
});
