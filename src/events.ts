import {
	HIDE_CITY_LABELS,
	HIDE_SOFT_REGION,
	SHOW_CITY_LABELS,
	SHOW_SOFT_REGION,
} from './const';

declare global {
	interface DocumentEventMap {
		[SHOW_SOFT_REGION]: CustomEvent<string>;
		[HIDE_SOFT_REGION]: CustomEvent<string>;
	}
}

export const eSHOW_CITY_LABELS = new Event(SHOW_CITY_LABELS);
export const eHIDE_CITY_LABELS = new Event(HIDE_CITY_LABELS);

/** @param region - the id of the region's button */
export const eSHOW_SOFT_REGION = (region: string) =>
	new CustomEvent(SHOW_SOFT_REGION, { detail: region });
export const eHIDE_SOFT_REGION = (region: string) =>
	new CustomEvent(HIDE_SOFT_REGION, { detail: region });
