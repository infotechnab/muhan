import { Platform, type AccessibilityRole } from 'react-native';

/**
 * The role of a tab: the Learn tabs and the home banners' dots. VoiceOver
 * gets no role at all from a view marked as a tab, so on iOS it is a button,
 * as in React Navigation's tab bar. VoiceOver still says which one is
 * selected.
 */
export const tabRole: AccessibilityRole = Platform.OS === 'ios' ? 'button' : 'tab';

/**
 * On the web, Tab reaches only the selected tab, and the arrow keys move to
 * the others (hooks/useWebKeyboard.ts). Elsewhere every tab stays a stop.
 */
export function tabStop(selected: boolean): 0 | -1 | undefined {
  if (Platform.OS !== 'web') return undefined;
  return selected ? 0 : -1;
}
