import L from 'leaflet';
import { type Place, searchPlaces } from '../mapping/nominatim';
import pingMarker from '../mapping/ping-marker';
import { query } from '../util';

export default function initAddressLookup(map: L.Map) {
	const input = query<HTMLInputElement>('#lookup-location');
	const popup = query('#popup-container');

	const showPlaces = (places: Place[]) => {
		const markers = places.map((place) => pingMarker(map, place));
		map.fitBounds(L.featureGroup(markers).getBounds().pad(0.5));
	};

	const search = async () => {
		if (!input.value) return;
		try {
			const places = await searchPlaces(input.value);
			input.value = '';
			if (places.length) {
				showPlaces(places);
			} else {
				alert('no results');
			}
		} catch (e) {
			console.warn(e);
			alert(e);
		}
	};

	const listPlaces = async () => {
		const search = input.value;
		if (!search) return;
		try {
			input.value = 'Loading';
			const places = await searchPlaces(search);
			input.value = 'Select an option';

			const list = document.createElement('ul');
			list.id = 'lookup-location-list-popup';
			for (const place of places) {
				const btn = document.createElement('button');
				btn.textContent = place.name;
				btn.onclick = () => {
					showPlaces([place]);
					input.value = '';
					popup.replaceChildren();
					popup.classList.add('hidden');
				};
				const li = document.createElement('li');
				li.appendChild(btn);
				list.appendChild(li);
			}
			popup.replaceChildren(list);
			popup.classList.remove('hidden');
		} catch (e) {
			console.warn(e);
			alert(e);
		}
	};

	input.addEventListener('keydown', (e) => {
		if (e.code === 'Enter') void search();
	});
	query('#lookup-location-enter').onclick = search;
	query('#lookup-location-clear').onclick = () => {
		input.value = '';
	};
	query('#lookup-location-list').onclick = listPlaces;
}
