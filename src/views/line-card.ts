// The selected line's numbers and stops, over the map.

import { lineById } from '../catalog';
import { getState, onChange, select } from '../state';
import { el, query } from '../util';
import { fade } from '../util/motion';
import { facts, stopList } from './line-details';

export const initLineCard = () => {
	const card = query('#line-card');

	const refresh = () => {
		const line = lineById(getState().selected);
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
		if (now.selected === before.selected) return;
		refresh();
		if (now.selected) void fade(card, 'in');
	});
};
