// What the page is showing. Every view reads this and redraws when it changes,
// so switching views keeps the zones shown and the line selected.

import {
	GROUPS,
	type GroupKey,
	type LineInfo,
	lineById,
	statusesOf,
} from './catalog';
import type { Status } from './data/projects';

export type View = 'map' | 'list' | 'line';
export const VIEWS: View[] = ['map', 'list', 'line'];

export interface State {
	view: View;
	/** A line id. */
	selected: string | null;
	groups: ReadonlySet<GroupKey>;
	/** Text to find in a stop's name. */
	city: string;
	/** An ISO 3166-2 code, or '' for all. */
	subdivision: string;
	/** Only lines with something at this stage, or '' for all. */
	status: Status | '';
}

const phone = window.matchMedia('(max-width: 650px)');
export const isPhone = (): boolean => phone.matches;
export const onPhoneChange = (listener: () => void) =>
	phone.addEventListener('change', listener);

const VIEW_KEY = 'hsr-view';
const savedView = (): View | undefined => {
	try {
		return VIEWS.find((view) => view === localStorage.getItem(VIEW_KEY));
	} catch {
		return undefined;
	}
};

let state: State = {
	view: savedView() ?? (isPhone() ? 'map' : 'list'),
	selected: null,
	groups: new Set(GROUPS.map(({ key }) => key)),
	city: '',
	subdivision: '',
	status: '',
};
export const getState = (): Readonly<State> => state;

type Listener = (state: Readonly<State>, before: Readonly<State>) => void;
const listeners: Listener[] = [];
/** Runs after every change, in the order added. */
export const onChange = (listener: Listener) => {
	listeners.push(listener);
};

export const update = (change: Partial<State>) => {
	const before = state;
	state = { ...state, ...change };
	for (const listener of listeners) listener(state, before);
};

/** Lowercase, without accents, so 'bogota' finds Bogotá. */
export const fold = (text: string): string =>
	text
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.trim();

export const isFiltered = ({
	city,
	subdivision,
	status,
}: State = state): boolean => Boolean(fold(city) || subdivision || status);
export const NO_FILTER = { city: '', subdivision: '', status: '' } as const;

export const matches = (
	line: LineInfo,
	{ city, subdivision, status }: State = state
): boolean => {
	const text = fold(city);
	return (
		(!status || statusesOf(line).includes(status)) &&
		(!subdivision ||
			line.stops.some((stop) => stop.subdivision === subdivision)) &&
		(!text || line.stops.some(({ name }) => fold(name).includes(text)))
	);
};

/** On the map: in a zone that is on, and through the filter. */
export const isShown = (line: LineInfo): boolean =>
	line.groups.some((key) => state.groups.has(key)) && matches(line);

/** Shows these zones and no others. */
export const showGroups = (keys: GroupKey[]) => {
	const groups = new Set(keys);
	const selected = lineById(state.selected);
	const hidden = selected && !selected.groups.some((each) => groups.has(each));
	update({ groups, ...(hidden && { selected: null }) });
};

export const toggleGroup = (key: GroupKey, on: boolean) =>
	showGroups(
		GROUPS.map((group) => group.key).filter((each) =>
			each === key ? on : state.groups.has(each)
		)
	);

/** Selects a line, making sure nothing hides it. */
export const select = (id: string | null) => {
	const line = lineById(id);
	if (!line) {
		update({ selected: null });
		return;
	}
	const groups = new Set(state.groups);
	if (!line.groups.some((key) => groups.has(key))) groups.add(line.groups[0]);
	update({
		selected: line.id,
		groups,
		...(!matches(line) && NO_FILTER),
	});
};

export const setFilter = (
	filter: Partial<Pick<State, 'city' | 'subdivision' | 'status'>>
) => {
	const next = { ...state, ...filter };
	const line = lineById(next.selected);
	const selected = line && matches(line, next) ? line.id : null;
	update({ ...filter, selected });
};

export const setView = (view: View) => {
	try {
		localStorage.setItem(VIEW_KEY, view);
	} catch {
		// Private windows can refuse storage. The view still changes.
	}
	update({ view });
};
