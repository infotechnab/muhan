import type { StyleProp, ViewStyle } from 'react-native';

import type { MapSetMessage } from './mapHtml';

export interface LocationMapProps {
  /** Where the map starts. Later changes are ignored: use `target`. */
  initial: { lat: number; lng: number; zoom: number };
  /** Moves the pin from outside, such as after a GPS fix. A new `revision` applies it. */
  target: (Omit<MapSetMessage, 'type'> & { revision: number }) | null;
  pinLabel: string;
  /** Describes the map for screen readers. */
  label: string;
  /** The person moved the pin by tapping or dragging. */
  onMove: (lat: number, lng: number) => void;
  /** 'error' when the map or its tiles can't load, such as offline. */
  onStatus?: (status: 'ready' | 'error') => void;
  style?: StyleProp<ViewStyle>;
}
