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

/** Makes an SVG element. */
export const svg = <K extends keyof SVGElementTagNameMap>(
	tag: K,
	attributes: Record<string, string | number>
): SVGElementTagNameMap[K] => {
	const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
	for (const [name, value] of Object.entries(attributes)) {
		element.setAttribute(name, String(value));
	}
	return element;
};

export const fetchJSON = async <T>(url: string | URL): Promise<T> => {
	const response = await fetch(url);
	if (!response.ok) throw new Error(`${response.status} from ${url}`);
	return response.json() as Promise<T>;
};
