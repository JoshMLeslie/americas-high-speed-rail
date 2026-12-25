/** The first match for a selector the page always has. */
export const query = <T extends Element = HTMLElement>(
	selector: string,
	within: ParentNode = document
): T => {
	const found = within.querySelector<T>(selector);
	if (!found) throw new ReferenceError(`nothing matches '${selector}'`);
	return found;
};

/** Makes an element. Text children are never read as HTML. */
export const el = <K extends keyof HTMLElementTagNameMap>(
	tag: K,
	attributes: Record<string, string | boolean> = {},
	...children: (Node | string)[]
): HTMLElementTagNameMap[K] => {
	const element = document.createElement(tag);
	for (const [name, value] of Object.entries(attributes)) {
		if (value === true) element.setAttribute(name, '');
		else if (value !== false) element.setAttribute(name, value);
	}
	element.append(...children);
	return element;
};

export const fetchJSON = async <T>(url: string | URL): Promise<T> => {
	const response = await fetch(url);
	if (!response.ok) throw new Error(`${response.status} from ${url}`);
	return response.json() as Promise<T>;
};
