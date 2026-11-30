import { useEffect } from 'react';
import { Platform } from 'react-native';

// Keys for the app's controls on the web. react-native-web presses a control
// on Enter, but on Space only if it is a button, and lets Space scroll the
// page instead. It also leaves Enter on a link to the browser, which does
// nothing with it unless the link is an <a>, and ours aren't. This adds the
// keys that native controls and the WAI-ARIA patterns for these roles have:
// - Space presses a checkbox, radio button, switch or tab;
// - Enter opens a link;
// - in a radio group, the arrow keys move to the next or previous radio
//   button and check it;
// - in a row of tabs, Left and Right move to the next or previous tab and
//   pick it, and Home and End to the first and last.
// It listens on the whole page, before react-native-web does, so every
// control has these keys. Android and iOS handle keys themselves.

const SPACE_ROLES = ['checkbox', 'radio', 'switch', 'tab'];

export function useWebKeyboard() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, []);
}

function onKeyDown(event: KeyboardEvent) {
  if (event.defaultPrevented || event.isComposing) return;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const control = event.target;
  if (!(control instanceof HTMLElement)) return;
  // The browser's own controls already have their keys.
  if (control.matches('a, button, input, select, textarea')) return;
  if (control.getAttribute('aria-disabled') === 'true') return;
  const role = control.getAttribute('role');
  if (!role) return;

  if ((event.key === ' ' || event.key === 'Spacebar') && SPACE_ROLES.includes(role)) {
    event.preventDefault();
    if (!event.repeat) control.click();
  } else if (event.key === 'Enter' && role === 'link') {
    event.preventDefault();
    control.click();
  } else if (role === 'radio' || role === 'tab') {
    moveInGroup(event, control, role);
  }
}

function moveInGroup(event: KeyboardEvent, control: HTMLElement, role: 'radio' | 'tab') {
  const group = control.closest(role === 'radio' ? '[role="radiogroup"]' : '[role="tablist"]');
  if (!group) return;
  const items = Array.from(group.querySelectorAll<HTMLElement>(`[role="${role}"]`)).filter(
    (item) => item.getAttribute('aria-disabled') !== 'true',
  );
  const at = items.indexOf(control);
  if (at < 0) return;

  let next: number;
  if (event.key === 'ArrowRight' || (role === 'radio' && event.key === 'ArrowDown')) {
    next = (at + 1) % items.length;
  } else if (event.key === 'ArrowLeft' || (role === 'radio' && event.key === 'ArrowUp')) {
    next = (at - 1 + items.length) % items.length;
  } else if (role === 'tab' && event.key === 'Home') {
    next = 0;
  } else if (role === 'tab' && event.key === 'End') {
    next = items.length - 1;
  } else {
    return;
  }
  event.preventDefault();
  if (next === at) return;
  items[next].focus();
  // One that is already chosen stays chosen: some answer chips clear the
  // answer when pressed again (components/ChoiceChips.tsx).
  const chosen = role === 'radio' ? 'aria-checked' : 'aria-selected';
  if (items[next].getAttribute(chosen) === 'true') return;
  items[next].click();
}
