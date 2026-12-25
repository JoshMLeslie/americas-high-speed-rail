// Which zones are on the map, and a way out of a filter set in the list.

import { GROUPS } from '../catalog';
import { STATUSES } from '../data/projects';
import {
	getState,
	isFiltered,
	NO_FILTER,
	onChange,
	setFilter,
	showGroups,
	toggleGroup,
} from '../state';
import { el, query } from '../util';

export const initZoneMenu = () => {
	const boxes = GROUPS.map(({ key, name }) => {
		const box = el('input', { type: 'checkbox', id: `zone-${key}` });
		box.onchange = () => toggleGroup(key, box.checked);
		const only = el(
			'button',
			{ type: 'button', class: 'link', 'aria-label': `Only ${name}` },
			'Only'
		);
		only.onclick = () => showGroups([key]);
		query('#zone-rows').append(
			el('div', { class: 'zone-row' }, el('label', {}, box, name), only)
		);
		return { key, box };
	});
	const all = query<HTMLButtonElement>('#zones-all');
	all.onclick = () => showGroups(GROUPS.map(({ key }) => key));
	const clearFilter = query<HTMLButtonElement>('#clear-filter');
	clearFilter.onclick = () => setFilter(NO_FILTER);

	const refresh = () => {
		const { groups, city, subdivision, status } = getState();
		for (const { key, box } of boxes) box.checked = groups.has(key);
		all.disabled = groups.size === GROUPS.length;
		const label = query('#zones-state');
		label.textContent = `${groups.size} of ${GROUPS.length}`;
		label.classList.toggle('on', groups.size < GROUPS.length);

		clearFilter.hidden = !isFiltered();
		clearFilter.textContent = `Clear filter: ${[
			city.trim(),
			subdivision.slice(3),
			status && STATUSES[status],
		]
			.filter(Boolean)
			.join(', ')}`;
	};
	refresh();
	onChange(refresh);
};
