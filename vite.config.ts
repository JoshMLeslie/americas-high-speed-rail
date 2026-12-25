import { defineConfig, type Plugin } from 'vite';
import { rankLines } from './src/ranking/index';

/** Works out the ranking once, at build time, for `virtual:ranking`. */
const ranking = (): Plugin => {
	const id = 'virtual:ranking';
	const resolved = `\0${id}`;
	return {
		name: 'ranking',
		resolveId: (source) => (source === id ? resolved : undefined),
		load: (source) =>
			source === resolved
				? `export default ${JSON.stringify(rankLines(), (_, value) =>
						typeof value === 'number' ? Number(value.toPrecision(4)) : value
					)}`
				: undefined,
	};
};

export default defineConfig({
	// Relative, so the site works at any path.
	base: './',
	plugins: [ranking()],
	build: {
		rollupOptions: {
			input: ['index.html', 'map.html'],
		},
	},
});
