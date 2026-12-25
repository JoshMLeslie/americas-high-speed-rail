// The zone switches above the map, and a card for the selected line.

import { GROUPS, lineById } from '../catalog';
import { STATUSES } from '../data/projects';
import {
	getState,
	isFiltered,
	NO_FILTER,
	onChange,
	select,
	setFilter,
	toggleGroup,
} from '../state';
import { el, query } from '../util';
import { fade } from '../util/motion';
import { facts, stopList } from './line-details';

export const initMapView = () => {
	const bar = query('#zone-bar');
	const card = query('#line-card');

	const buttons = GROUPS.map(({ key, name }) => {
		const button = el('button', { type: 'button' }, name);
		button.onclick = () => toggleGroup(key, !getState().groups.has(key));
		bar.append(button);
		return { key, button };
	});
	const clearFilter = el('button', { type: 'button', class: 'clear' });
	clearFilter.onclick = () => setFilter(NO_FILTER);
	bar.append(clearFilter);

	const refresh = () => {
		const { groups, selected, city, subdivision, status } = getState();
		for (const { key, button } of buttons) {
			button.setAttribute('aria-pressed', String(groups.has(key)));
		}
		// A filter set in the list still applies here, so say so.
		clearFilter.hidden = !isFiltered();
		clearFilter.textContent = `Clear filter: ${[
			city.trim(),
			subdivision.slice(3),
			status && STATUSES[status],
		]
			.filter(Boolean)
			.join(', ')}`;

		const line = lineById(selected);
		card.hidden = !line;
		if (!line) {
			card.replaceChildren();
			return;
		}
		const close = el('button', { type: 'button' }, 'Close');
		close.onclick = () => select(null);
		card.replaceChildren(
			el('div', { class: 'card-head' }, el('h2', {}, line.name), close),
			facts(line),
			stopList(line)
		);
		card.scrollTop = 0;
	};
	refresh();
	onChange((now, before) => {
		refresh();
		if (now.selected && now.selected !== before.selected) {
			void fade(card, 'in');
		}
	});
};
