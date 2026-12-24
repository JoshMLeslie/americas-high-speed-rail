// Drag a shape around the map.
// Adapted from https://github.com/Leaflet/Path.Drag.js

import L from 'leaflet';

/** The parts of L.Draggable that Leaflet leaves out of its types. */
interface DraggableInternals {
	_lastEvent: MouseEvent | TouchEvent;
	_startPoint: L.Point;
}

const internals = (draggable: L.Draggable) =>
	draggable as unknown as DraggableInternals;

/** Reports drags without moving the element, since the shape redraws itself. */
class PathDraggable extends L.Draggable {
	_updatePosition() {
		this.fire('drag', { originalEvent: internals(this)._lastEvent });
	}
}

type Shape = L.LatLng[] | L.LatLng[][] | L.LatLng[][][];

const move = (map: L.Map, latLngs: Shape, by: L.Point): Shape =>
	latLngs.map((item) =>
		Array.isArray(item)
			? move(map, item, by)
			: map.unproject(map.project(item).add(by))
	) as Shape;

const enableDrag = (path: L.Polyline, map: L.Map) => {
	const element = path.getElement() as HTMLElement;
	const draggable = new PathDraggable(element, element, true);
	let last: L.Point;

	draggable.on('dragstart', () => {
		last = internals(draggable)._startPoint;
		path.closePopup().fire('movestart').fire('dragstart');
	});
	draggable.on('drag', (event) => {
		const { originalEvent } = event as L.LeafletEvent & {
			originalEvent: MouseEvent | TouchEvent;
		};
		const pointer =
			'touches' in originalEvent ? originalEvent.touches[0] : originalEvent;
		const next = L.point(pointer.clientX, pointer.clientY);
		path.setLatLngs(move(map, path.getLatLngs(), next.subtract(last)));
		last = next;
		path.fire('drag').fire('move');
	});
	draggable.on('dragend', () => {
		path.fire('moveend').fire('dragend');
	});
	draggable.enable();
};

L.Polyline.addInitHook(function (this: L.Polyline) {
	if (!this.options.draggable) return;
	this.once('add', () => {
		enableDrag(this, (this as unknown as { _map: L.Map })._map);
	});
});
