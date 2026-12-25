import { ZONES, type ZoneId } from './data/zones';
import {
	linesIn,
	linesThrough,
	stopOf,
	subdivisionsWithLines,
	zoneOf,
} from './network';
import type { Group, ShownLines } from './shown-lines';
import type { Line } from './types';
import { query } from './util';

const uniqueStops = (lines: Line[]) => [
	...new Set(lines.flatMap(({ stops }) => stops)),
];

/** A zone frames its own stops, not the far ends of its joins. */
const zoneGroup = (zone: ZoneId | null): Group => {
	const lines = linesIn(zone);
	return {
		lines,
		stops: uniqueStops(lines).filter((id) => !zone || zoneOf(id) === zone),
	};
};

const GROUPS: { key: string; name: string; group: Group }[] = [
	...(Object.keys(ZONES) as ZoneId[]).map((zone) => ({
		key: zone,
		name: ZONES[zone].name,
		group: zoneGroup(zone),
	})),
	{ key: 'outside', name: 'Rest of the Americas', group: zoneGroup(null) },
];

const showEveryZone = (shown: ShownLines) => {
	for (const { key, group } of GROUPS) shown.show(key, group);
};

export const initZoneButtons = (shown: ShownLines) => {
	const container = query('#zone-buttons');
	for (const { key, name, group } of GROUPS) {
		const button = document.createElement('button');
		button.type = 'button';
		button.id = `zone-${key}`;
		button.textContent = name;
		button.onclick = () => {
			if (shown.has(key)) {
				shown.hide(key);
			} else {
				shown.show(key, group);
				shown.flyTo(key);
			}
		};
		shown.onChange(() => {
			button.setAttribute('aria-pressed', String(shown.has(key)));
		});
		container.append(button);
	}
	showEveryZone(shown);

	const outline = query<HTMLInputElement>('#outline-zones');
	outline.addEventListener('change', () => shown.setOutlined(outline.checked));
};

/** Shows only the lines through one state, or every zone again. */
export const initStateSelector = (shown: ShownLines) => {
	const selector = query<HTMLSelectElement>('#state-selector');
	selector.add(new Option('All', ''));
	for (const code of subdivisionsWithLines('US')) {
		selector.add(new Option(code.slice(3), code));
	}

	selector.addEventListener('change', () => {
		const state = selector.value;
		shown.hideAll();
		if (!state) {
			showEveryZone(shown);
			return;
		}
		const lines = linesThrough(state);
		shown.show('state', {
			lines,
			stops: uniqueStops(lines).filter(
				(id) => stopOf(id).subdivision === state
			),
		});
		shown.flyTo('state');
	});

	// Turning a zone back on leaves the state behind.
	shown.onChange(() => {
		if (GROUPS.some(({ key }) => shown.has(key)) && shown.has('state')) {
			selector.value = '';
			shown.hide('state');
		}
	});
};
