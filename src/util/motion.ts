// Movement and fades, all skipped for people who ask for less motion.

import type L from 'leaflet';

const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
export const canMove = (): boolean => !lessMotion.matches;

const FLY_SECONDS = 0.9;
const FADE_MS = 220;

/** Marks the map while it flies, so stops can hide instead of stretching. */
const markFlight = (map: L.Map) => {
	const { classList } = map.getContainer();
	classList.add('flying');
	map.once('moveend', () => classList.remove('flying'));
};

/** Flies to a place, or jumps there when motion is off. */
export const flyTo = (map: L.Map, at: L.LatLngExpression, zoom: number) => {
	if (!canMove()) {
		map.setView(at, zoom, { animate: false });
		return;
	}
	markFlight(map);
	map.flyTo(at, zoom, { duration: FLY_SECONDS });
};

export const flyToBounds = (
	map: L.Map,
	bounds: L.LatLngBounds,
	options: L.FitBoundsOptions
) => {
	if (!canMove()) {
		map.fitBounds(bounds, { ...options, animate: false });
		return;
	}
	markFlight(map);
	map.flyToBounds(bounds, { ...options, duration: FLY_SECONDS });
};

/** @returns when the fade is over, which is at once when motion is off */
export const fade = async (
	element: Element | undefined,
	direction: 'in' | 'out'
): Promise<void> => {
	if (!element || !canMove()) return;
	// Something fading out may be wanted back before it is gone.
	for (const running of element.getAnimations()) running.cancel();
	const steps = [{ opacity: 0 }, { opacity: 1 }];
	const animation = element.animate(
		direction === 'in' ? steps : steps.reverse(),
		// Stay faded out until the caller removes the element.
		{ duration: FADE_MS, easing: 'ease-out', fill: 'backwards' }
	);
	if (direction === 'out') animation.effect?.updateTiming({ fill: 'forwards' });
	// A fade that is cut short has still ended.
	await animation.finished.catch(() => undefined);
};
