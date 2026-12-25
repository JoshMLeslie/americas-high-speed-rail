// Every line in a sortable list beside the map.

import { GROUPS, type Group, type LineInfo, number } from '../catalog';
import { subdivisionsWithLines } from '../network';
import {
	fold,
	getState,
	isFiltered,
	matches,
	onChange,
	select,
	setFilter,
	setView,
	toggleGroup,
} from '../state';
import { el, query } from '../util';
import { facts, stopList } from './line-details';

type SortKey = 'name' | 'km' | 'stops';
const compare: Record<SortKey, (a: LineInfo, b: LineInfo) => number> = {
	name: (a, b) => a.name.localeCompare(b.name),
	km: (a, b) => a.km - b.km,
	stops: (a, b) => a.stops.length - b.stops.length || a.km - b.km,
};

interface Row {
	line: LineInfo;
	item: HTMLLIElement;
	button: HTMLButtonElement;
	via: HTMLElement;
}

interface Section {
	group: Group;
	open: boolean;
	head: HTMLElement;
	toggle: HTMLButtonElement;
	onMap: HTMLInputElement;
	count: HTMLElement;
	body: HTMLUListElement;
	rows: Row[];
}

const TYPE_DELAY_MS = 150;

export const initListView = () => {
	const list = query('#list');
	const cityInput = query<HTMLInputElement>('#city-filter');
	const clearCity = query<HTMLButtonElement>('#city-filter-clear');
	const stateSelect = query<HTMLSelectElement>('#state-filter');
	const status = query('#list-status');

	let sort: SortKey = 'name';
	let ascending = true;
	/** A join is listed under both zones, so only one of its rows opens. */
	let openedIn: Section | null = null;

	const createRow = (line: LineInfo, longest: number): Row => {
		const via = el('span', { class: 'quiet' });
		const button = el(
			'button',
			{ type: 'button', class: 'row columns', 'aria-expanded': 'false' },
			el('span', { class: 'chevron', 'aria-hidden': 'true' }),
			el(
				'span',
				{},
				el('span', { class: 'name' }, line.name),
				...(line.trunk ? [el('span', { class: 'tag' }, 'Backhaul')] : []),
				via
			),
			el('span', { class: 'number' }, number(line.km)),
			el('span', { class: 'number' }, String(line.stops.length)),
			el(
				'span',
				{ class: 'bar', 'aria-hidden': 'true' },
				...line.segments.map(({ km, type }) =>
					el('span', { class: type, style: `width:${(km / longest) * 100}%` })
				)
			)
		);
		return { line, item: el('li', {}, button), button, via };
	};

	const createSection = (group: Group): Section => {
		const longest = Math.max(...group.lines.map(({ km }) => km));
		const count = el('span', { class: 'quiet' });
		const toggle = el(
			'button',
			{
				type: 'button',
				'aria-expanded': 'true',
				'aria-controls': `lines-${group.key}`,
			},
			el('span', { class: 'chevron', 'aria-hidden': 'true' }),
			group.name,
			count
		);
		const onMap = el('input', {
			type: 'checkbox',
			id: `on-map-${group.key}`,
			'aria-label': `${group.name} on map`,
		});
		const section: Section = {
			group,
			open: true,
			toggle,
			onMap,
			count,
			head: el(
				'div',
				{ class: 'section-head' },
				el('h2', {}, toggle),
				el('label', {}, onMap, 'On map')
			),
			body: el('ul', { id: `lines-${group.key}` }),
			rows: group.lines.map((line) => createRow(line, longest)),
		};
		toggle.onclick = () => {
			section.open = !section.open;
			refresh();
		};
		onMap.onchange = () => toggleGroup(group.key, onMap.checked);
		for (const { line, button } of section.rows) {
			button.onclick = () => {
				const isOpen = getState().selected === line.id && openedIn === section;
				openedIn = isOpen ? null : section;
				select(isOpen ? null : line.id);
			};
		}
		list.append(section.head, section.body);
		return section;
	};

	const sections = GROUPS.map(createSection);
	const clearFilters = el('button', { type: 'button' }, 'Clear filters');
	const empty = el(
		'div',
		{ class: 'empty' },
		el('p', {}, 'No matching lines'),
		clearFilters
	);
	list.append(empty);

	/** Names the stop that matched when it is not in the line's name. */
	const viaText = ({ stops }: LineInfo): string => {
		const text = fold(getState().city);
		if (!text) return '';
		const hits = stops.filter(({ name }) => fold(name).includes(text));
		const ends = [stops[0], stops[stops.length - 1]];
		return hits.length && !hits.some((stop) => ends.includes(stop))
			? ` via ${hits[0].name}`
			: '';
	};

	const refresh = () => {
		const { selected, groups, city, subdivision } = getState();
		const holdsSelected = (section: Section) =>
			section.rows.some(({ line }) => line.id === selected);
		if (!openedIn || !holdsSelected(openedIn)) {
			openedIn =
				sections.find((s) => holdsSelected(s) && groups.has(s.group.key)) ??
				null;
			if (openedIn) openedIn.open = true;
		}

		const found = new Set<string>();
		for (const section of sections) {
			const { group, head, toggle, onMap, count, body, rows, open } = section;
			const hits = rows.filter(({ line }) => matches(line));
			for (const { line } of hits) found.add(line.id);
			const on = groups.has(group.key);
			head.hidden = !hits.length;
			body.hidden = !hits.length || !open;
			head.classList.toggle('off', !on);
			body.classList.toggle('off', !on);
			toggle.setAttribute('aria-expanded', String(open));
			onMap.checked = on;
			count.textContent = isFiltered()
				? `${hits.length} of ${rows.length}`
				: `${rows.length} lines`;

			for (const { line, item, button, via } of rows) {
				item.hidden = !matches(line);
				via.textContent = viaText(line);
				const opened = line.id === selected && section === openedIn;
				item.classList.toggle('selected', opened);
				button.setAttribute('aria-expanded', String(opened));
				item.querySelector('.details')?.remove();
				if (!opened) continue;
				const showOnMap = el(
					'button',
					{ type: 'button', class: 'phone-only' },
					'Show on map'
				);
				showOnMap.onclick = () => setView('map');
				item.append(
					el('div', { class: 'details' }, facts(line), stopList(line), showOnMap)
				);
			}
		}
		empty.hidden = found.size > 0;
		status.textContent = isFiltered()
			? `${found.size} matching ${found.size === 1 ? 'line' : 'lines'}`
			: '';
		if (document.activeElement !== cityInput) cityInput.value = city;
		clearCity.hidden = !cityInput.value;
		stateSelect.value = subdivision;
	};

	const reveal = () => {
		if (!openedIn) return;
		const item = openedIn.rows.find(
			({ line }) => line.id === getState().selected
		)?.item;
		item?.scrollIntoView({ block: 'nearest' });
	};

	const sortButtons =
		document.querySelectorAll<HTMLButtonElement>('#sort button');
	const applySort = () => {
		for (const { body, rows } of sections) {
			const sorted = [...rows].sort(
				(a, b) =>
					// The backhaul leads its zone, whatever the order.
					Number(b.line.trunk) - Number(a.line.trunk) ||
					(ascending ? 1 : -1) * compare[sort](a.line, b.line)
			);
			body.append(...sorted.map(({ item }) => item));
		}
		for (const button of sortButtons) {
			const active = button.dataset.sort === sort;
			button.setAttribute('aria-pressed', String(active));
			button.classList.toggle('ascending', ascending);
		}
	};
	for (const button of sortButtons) {
		button.onclick = () => {
			const key = button.dataset.sort as SortKey;
			ascending = key === sort ? !ascending : key === 'name';
			sort = key;
			applySort();
			reveal();
		};
	}

	stateSelect.add(new Option('Any', ''));
	for (const code of subdivisionsWithLines('US')) {
		stateSelect.add(new Option(code.slice(3), code));
	}
	stateSelect.onchange = () => setFilter({ subdivision: stateSelect.value });

	let typing: number | undefined;
	cityInput.oninput = () => {
		clearCity.hidden = !cityInput.value;
		window.clearTimeout(typing);
		typing = window.setTimeout(
			() => setFilter({ city: cityInput.value }),
			TYPE_DELAY_MS
		);
	};
	clearCity.onclick = () => {
		window.clearTimeout(typing);
		cityInput.value = '';
		setFilter({ city: '' });
		cityInput.focus();
	};
	clearFilters.onclick = () => {
		cityInput.value = '';
		setFilter({ city: '', subdivision: '' });
	};

	applySort();
	refresh();
	reveal();
	onChange((now, before) => {
		refresh();
		if (now.selected !== before.selected || now.view !== before.view) reveal();
	});
};
