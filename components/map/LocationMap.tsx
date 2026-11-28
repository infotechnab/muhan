import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import type { ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';

import { WEB_URL } from '@/constants/ApiConfig';
import { openLink } from '@/lib/links';
import { mapHtml, parseMapMessage } from './mapHtml';
import type { LocationMapProps } from './types';

const BASE_URL = `${WEB_URL}/`;

/** The location map on Android and iOS: the Leaflet page in a WebView. */
export default function LocationMap({
  initial,
  target,
  pinLabel,
  label,
  onMove,
  onStatus,
  style,
}: LocationMapProps) {
  const webView = useRef<WebView<object>>(null);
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
    webView.current?.postMessage(JSON.stringify({ type: 'set', ...position }));
  };

  useEffect(sendTarget, [target?.revision]);

  const onMessage = (event: WebViewMessageEvent) => {
    const message = parseMapMessage(event.nativeEvent.data);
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

  // The page itself may load; any link (the map credits) opens in the browser.
  const onShouldStartLoadWithRequest = (request: ShouldStartLoadRequest) => {
    if (request.url === BASE_URL || request.url.startsWith('about:'))
      return true;
    if (/^https:\/\//i.test(request.url)) openLink(request.url);
    return false;
  };

  return (
    <View style={style} accessible accessibilityLabel={label}>
      {/* WebView 14 types make its props `never` without a type argument. */}
      <WebView<object>
        ref={webView}
        source={{ html, baseUrl: BASE_URL }}
        originWhitelist={['https://*', 'about:*']}
        onMessage={onMessage}
        onShouldStartLoadWithRequest={onShouldStartLoadWithRequest}
        onError={() => callbacks.current.onStatus?.('error')}
        javaScriptEnabled
        domStorageEnabled={false}
        allowFileAccess={false}
        allowFileAccessFromFileURLs={false}
        allowUniversalAccessFromFileURLs={false}
        mixedContentMode="never"
        setSupportMultipleWindows={false}
        javaScriptCanOpenWindowsAutomatically={false}
        nestedScrollEnabled
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        textZoom={100}
        webviewDebuggingEnabled={__DEV__}
      />
    </View>
  );
}
