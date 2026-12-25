// Opens and closes the toolbar's menus. A button names its menu in data-menu.
// On phones they are sheets, and the ones marked data-phone-only join in: on
// desktop those are always on the page, so they have no button.

import { isPhone, onPhoneChange } from '../state';
import { query } from '../util';

interface Menu {
	button: HTMLButtonElement;
	panel: HTMLElement;
	phoneOnly: boolean;
}

const menus: Menu[] = [];
const isMenu = ({ phoneOnly }: Menu) => !phoneOnly || isPhone();
const isOpen = (menu: Menu) => isMenu(menu) && !menu.panel.hidden;

const setOpen = (menu: Menu, open: boolean) => {
	if (!isMenu(menu)) return;
	menu.panel.hidden = !open;
	menu.button.setAttribute('aria-expanded', String(open));
};

export const closeMenus = () => {
	for (const menu of menus) setOpen(menu, false);
};

/** Closes the open menu, if any. @returns whether there was one */
export const dismissMenu = (): boolean => {
	const open = menus.find(isOpen);
	if (!open) return false;
	setOpen(open, false);
	open.button.focus();
	return true;
};

export const initMenus = () => {
	const buttons =
		document.querySelectorAll<HTMLButtonElement>('button[data-menu]');
	for (const button of buttons) {
		const { menu: id = '', phoneOnly } = button.dataset;
		const menu: Menu = {
			button,
			panel: query(`#${id}`),
			phoneOnly: phoneOnly !== undefined,
		};
		menus.push(menu);
		button.setAttribute('aria-controls', id);
		button.onclick = () => {
			const open = !isOpen(menu);
			closeMenus();
			setOpen(menu, open);
			if (open) menu.panel.querySelector<HTMLInputElement>('#place')?.focus();
		};
		query('.menu-close', menu.panel).onclick = dismissMenu;
	}

	// A click elsewhere closes a menu. A sheet stays, so the map above it can
	// be moved while a layer is chosen.
	document.addEventListener('click', ({ target }) => {
		if (isPhone() || !(target instanceof Node)) return;
		for (const menu of menus) {
			if (menu.panel.contains(target) || menu.button.contains(target)) continue;
			setOpen(menu, false);
		}
	});

	const settle = () => {
		for (const menu of menus) {
			menu.panel.hidden = isMenu(menu);
			menu.button.setAttribute('aria-expanded', 'false');
		}
	};
	onPhoneChange(settle);
	settle();
};
