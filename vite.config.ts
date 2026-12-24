import { defineConfig } from 'vite';

export default defineConfig({
	// Relative, so the site works at any path.
	base: './',
	build: {
		rollupOptions: {
			input: ['index.html', 'map.html'],
		},
	},
});
