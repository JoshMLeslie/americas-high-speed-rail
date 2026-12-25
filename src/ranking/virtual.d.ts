declare module 'virtual:ranking' {
	const ranks: Record<string, import('./index').LineRank>;
	export default ranks;
}
