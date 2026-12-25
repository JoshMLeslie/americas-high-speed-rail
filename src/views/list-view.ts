// Every line in a sortable list beside the map.

import {
	GROUPS,
	type Group,
	LINE_INFO,
	type LineInfo,
	millions,
	number,
	percent,
	statusLabel,
} from '../catalog';
import { type Status, STATUSES } from '../data/projects';
import { subdivisionsWithLines } from '../network';
import {
	fold,
	getState,
	isFiltered,
	matches,
	NO_FILTER,
	onChange,
	select,
	setFilter,
	setView,
	toggleGroup,
} from '../state';
import { el, query } from '../util';
import { facts, stopList } from './line-details';

type SortKey = 'name' | 'km' | 'riders' | 'return';
/** Lines without a price sort below every line that has one. */
const returnOf = ({ rank }: LineInfo) =>
	rank.place ? (rank.network?.low ?? 0) : -1;
const compare: Record<SortKey, (a: LineInfo, b: LineInfo) => number> = {
	name: (a, b) => a.name.localeCompare(b.name),
	km: (a, b) => a.km - b.km,
	riders: (a, b) => a.rank.riders - b.rank.riders,
	return: (a, b) => returnOf(a) - returnOf(b),
};

interface Row {
	line: LineInfo;
	item: HTMLLIElement;
	button: HTMLButtonElement;
	via: HTMLElement;
}

interface Section {
	/** The list without zones has every line and no key. */
	group: Omit<Group, 'key'> & { key: Group['key'] | null };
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
	const statusSelect = query<HTMLSelectElement>('#status-filter');
	const announcement = query('#list-status');

	const grouping = query<HTMLInputElement>('#group-by-zone');
	let sort: SortKey = 'return';
	let ascending = false;
	/** A join is listed under both zones, so only one of its rows opens. */
	let openedIn: Section | null = null;
	let lastSelected: string | null = null;

	const createRow = (line: LineInfo, longest: number): Row => {
		const via = el('span', { class: 'quiet' });
		const status = statusLabel(line);
		const tags = [
			...(line.trunk ? [el('span', { class: 'tag' }, 'Backhaul')] : []),
			...(status
				? [el('span', { class: `tag ${status.status}` }, status.text)]
				: []),
		];
		const button = el(
			'button',
			{ type: 'button', class: 'row columns', 'aria-expanded': 'false' },
			el('span', { class: 'chevron', 'aria-hidden': 'true' }),
			el(
				'span',
				{},
				el('span', { class: 'name' }, line.name),
				via,
				...(tags.length ? [el('span', { class: 'tags' }, ...tags)] : [])
			),
			el('span', { class: 'number' }, number(line.km)),
			el(
				'span',
				{ class: 'number' },
				line.rank.place ? millions(line.rank.riders) : '–'
			),
			el(
				'span',
				{ class: 'number' },
				line.rank.place ? percent(line.rank.network?.low ?? 0) : '–'
			),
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

	const createSection = (group: Section['group']): Section => {
		const { key } = group;
		const listId = `lines-${key ?? 'all'}`;
		const longest = Math.max(...group.lines.map(({ km }) => km));
		const count = el('span', { class: 'quiet' });
		const toggle = el(
			'button',
			{
				type: 'button',
				'aria-expanded': String(!key),
				'aria-controls': listId,
			},
			el('span', { class: 'chevron', 'aria-hidden': 'true' }),
			group.name,
			count
		);
		const onMap = el('input', {
			type: 'checkbox',
			id: `on-map-${key ?? 'all'}`,
			'aria-label': `${group.name} on map`,
		});
		const section: Section = {
			group,
			// Zones start closed. The list without zones is all there is, so open.
			open: !key,
			toggle,
			onMap,
			count,
			head: el(
				'div',
				{ class: 'section-head' },
				el('h2', {}, toggle),
				...(key ? [el('label', {}, onMap, 'On map')] : [])
			),
			body: el('ul', { id: listId }),
			rows: group.lines.map((line) => createRow(line, longest)),
		};
		toggle.onclick = () => {
			section.open = !section.open;
			refresh();
		};
		if (key) onMap.onchange = () => toggleGroup(key, onMap.checked);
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

	const sections = [
		...GROUPS,
		{ key: null, name: 'All lines', lines: LINE_INFO },
	].map(createSection);
	const isListed = ({ group }: Section) => Boolean(group.key) === grouping.checked;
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
		const { selected, groups, city, subdivision, status } = getState();
		const holdsSelected = (section: Section) =>
			section.rows.some(({ line }) => line.id === selected);
		if (!openedIn || !holdsSelected(openedIn) || !isListed(openedIn)) {
			openedIn =
				sections.find(
					(section) =>
						isListed(section) &&
						holdsSelected(section) &&
						(!section.group.key || groups.has(section.group.key))
				) ?? null;
		}
		// A line picked on the map may be in a zone that is closed.
		if (openedIn && selected !== lastSelected) openedIn.open = true;
		lastSelected = selected;

		const found = new Set<string>();
		for (const section of sections) {
			const { group, head, toggle, onMap, count, body, rows, open } = section;
			const hits = rows.filter(({ line }) => matches(line));
			for (const { line } of hits) found.add(line.id);
			const on = !group.key || groups.has(group.key);
			head.hidden = !hits.length || !isListed(section);
			body.hidden = head.hidden || !open;
			head.classList.toggle('off', !on);
			body.classList.toggle('off', !on);
			toggle.setAttribute('aria-expanded', String(open));
			onMap.checked = on;
			count.textContent = isFiltered()
				? `${hits.length} of ${rows.length}`
				: `${rows.length} lines`;

			if (!isListed(section)) continue;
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
		announcement.textContent = isFiltered()
			? `${found.size} matching ${found.size === 1 ? 'line' : 'lines'}`
			: '';
		if (document.activeElement !== cityInput) cityInput.value = city;
		clearCity.hidden = !cityInput.value;
		stateSelect.value = subdivision;
		statusSelect.value = status;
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
		for (const { group, body, rows } of sections) {
			const sorted = [...rows].sort(
				(a, b) =>
					// The backhaul leads its zone, whatever the order.
					(group.key ? Number(b.line.trunk) - Number(a.line.trunk) : 0) ||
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
	for (const [status, name] of Object.entries(STATUSES)) {
		statusSelect.add(new Option(name, status));
	}
	statusSelect.onchange = () =>
		setFilter({ status: statusSelect.value as Status | '' });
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
		setFilter(NO_FILTER);
	};

	grouping.onchange = () => {
		refresh();
		reveal();
	};

	applySort();
	refresh();
	reveal();
	onChange((now, before) => {
		if (
			now.city !== before.city ||
			now.subdivision !== before.subdivision ||
			now.status !== before.status
		) {
			// Matches should not hide in closed zones. Clearing closes them again.
			for (const section of sections) {
				section.open =
					!section.group.key || isFiltered() || section === openedIn;
			}
		}
		refresh();
		if (now.selected !== before.selected || now.view !== before.view) reveal();
	});
};
