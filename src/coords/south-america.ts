import type { States } from '../types';

const states: States = {
	Argentina: {
		'Buenos Aires': [-34.603722, -58.381592],
		Córdoba: [-31.420083, -64.188776],
		Rosario: [-32.944242, -60.650539],
		Mendoza: [-32.889458, -68.845839],
	},
	Brazil: {
		'São Paulo': [-23.55052, -46.633308],
		'Rio de Janeiro': [-22.906847, -43.172896],
		Brasília: [-15.794229, -47.882166],
		Salvador: [-12.971399, -38.501632],
		Manaus: [-3.3380, -60.2174],
	},
	Chile: {
		Santiago: [-33.44889, -70.669265],
		Valparaíso: [-33.047238, -71.612686],
		Concepción: [-36.826992, -73.049766],
		'La Serena': [-29.904053, -71.248949],
	},
	Colombia: {
		Bogotá: [4.711, -74.072092],
		Medellín: [6.244203, -75.581215],
		Cali: [3.451647, -76.531985],
		Cartagena: [10.391049, -75.479426],
	},
	Peru: {
		Lima: [-12.046374, -77.042793],
		Arequipa: [-16.409047, -71.537451],
		Cusco: [-13.53195, -71.967463],
		Trujillo: [-8.109052, -79.021534],
	},
};

export default states;
