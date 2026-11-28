import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { View } from 'react-native';

import { mapHtml, parseMapMessage } from './mapHtml';
import type { LocationMapProps } from './types';

/**
 * The location map on the web: the Leaflet page in a sandboxed iframe. It can
 * run its scripts and open the map credits in a new tab, but it can't reach
 * this page, its storage or the person's sign-in.
 */
export default function LocationMap({
  initial,
  target,
  pinLabel,
  label,
  onMove,
  onStatus,
  style,
}: LocationMapProps) {
  const frame = useRef<HTMLIFrameElement | null>(null);
  const ready = useRef(false);
  const latestTarget = useRef(target);
  const callbacks = useRef({ onMove, onStatus });
  // Kept current for the map's messages; set before other effects run.
  useLayoutEffect(() => {
    latestTarget.current = target;
    callbacks.current = { onMove, onStatus };
  });

  // Built once: a new page would reload the map.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const html = useMemo(() => mapHtml({ ...initial, pinLabel }), []);

  const sendTarget = () => {
    const next = latestTarget.current;
    if (!next || !ready.current) return;
    const { revision, ...position } = next;
    // The sandboxed page has no origin of its own, so '*' is the only target.
    frame.current?.contentWindow?.postMessage(
      JSON.stringify({ type: 'set', ...position }),
      '*',
    );
  };

  useEffect(sendTarget, [target?.revision]);

  useEffect(() => {
    const listener = (event: MessageEvent) => {
      // Only messages from this map's own frame.
      if (!frame.current || event.source !== frame.current.contentWindow)
        return;
      const message = parseMapMessage(event.data);
      if (!message) return;
      if (message.type === 'ready') {
        ready.current = true;
        callbacks.current.onStatus?.('ready');
        sendTarget();
      } else if (message.type === 'error') {
        callbacks.current.onStatus?.('error');
      } else {
        callbacks.current.onMove(message.lat, message.lng);
      }
    };
    window.addEventListener('message', listener);
    return () => window.removeEventListener('message', listener);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={style}>
      {React.createElement('iframe', {
        ref: frame,
        srcDoc: html,
        title: label,
        sandbox: 'allow-scripts allow-popups allow-popups-to-escape-sandbox',
        referrerPolicy: 'origin',
        style: { border: 0, width: '100%', height: '100%', display: 'block' },
      })}
    </View>
  );
}
