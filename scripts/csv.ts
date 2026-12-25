import { readdirSync, readFileSync } from 'node:fs';

/** Splits a CSV line, keeping commas inside quotes. */
export const cells = (line: string): string[] =>
	[...line.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map(([, cell]) =>
		cell.replace(/^"|"$/g, '').replaceAll('""', '"')
	);

export const readRows = (path: string): Record<string, string>[] => {
	const [head, ...lines] = readFileSync(path, 'latin1').trim().split(/\r?\n/);
	const names = cells(head);
	return lines.map((line) => {
		const values = cells(line);
		return Object.fromEntries(names.map((name, i) => [name, values[i]]));
	});
};

/** The file with the latest year in its name. */
export const newest = (folder: string, pattern: RegExp): string => {
	const found = readdirSync(folder)
		.filter((name) => pattern.test(name))
		.sort()
		.at(-1);
	if (!found) throw new Error(`no file like ${pattern} in ${folder}`);
	return found;
};
