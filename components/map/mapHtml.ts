import {
  MAP_ATTRIBUTION,
  MAP_ATTRIBUTION_URL,
  MAP_TILE_URL,
} from '@/constants/ApiConfig';
import Colors from '@/constants/Colors';

// The map is a small Leaflet page. The phone apps show it in a WebView and the
// web app in a sandboxed iframe, so both use the same map code. Messages go
// both ways as JSON strings:
//   page -> app: {type: 'ready'} | {type: 'error'} | {type: 'move', lat, lng}
//   app -> page: {type: 'set', lat, lng, accuracy?, zoom?}

/** Leaflet from unpkg, pinned and checked with Subresource Integrity. */
const LEAFLET_VERSION = '1.9.4';
const LEAFLET_JS = `https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.js`;
const LEAFLET_JS_SRI = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
const LEAFLET_CSS = `https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.css`;
const LEAFLET_CSS_SRI = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';

export type MapMessage =
  | { type: 'ready' }
  | { type: 'error' }
  | { type: 'move'; lat: number; lng: number };

export interface MapSetMessage {
  type: 'set';
  lat: number;
  lng: number;
  accuracy?: number;
  zoom?: number;
}

export interface MapConfig {
  lat: number;
  lng: number;
  zoom: number;
  /** Shown when the pin itself gets focus (screen readers, keyboard). */
  pinLabel: string;
}

/** Turns a message from the page into a checked MapMessage, or null. */
export function parseMapMessage(raw: unknown): MapMessage | null {
  if (typeof raw !== 'string' || raw.length > 500) return null;
  let data: any;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (data?.type === 'ready' || data?.type === 'error')
    return { type: data.type };
  if (data?.type === 'move' && isLatitude(data.lat) && isLongitude(data.lng)) {
    return { type: 'move', lat: data.lat, lng: data.lng };
  }
  return null;
}

export function isLatitude(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= -90 &&
    value <= 90
  );
}

export function isLongitude(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= -180 &&
    value <= 180
  );
}

/** JSON that is safe inside a <script> element. */
function scriptJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function escapeHtml(text: string): string {
  return text.replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ]!,
  );
}

export function mapHtml(config: MapConfig): string {
  const attribution = `<a href="${escapeHtml(MAP_ATTRIBUTION_URL)}" target="_blank" rel="noopener noreferrer">${escapeHtml(MAP_ATTRIBUTION)}</a>`;
  const settings = scriptJson({
    lat: config.lat,
    lng: config.lng,
    zoom: config.zoom,
    pinLabel: config.pinLabel,
    tileUrl: MAP_TILE_URL,
    attribution,
  });

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' https://unpkg.com; style-src 'unsafe-inline' https://unpkg.com; img-src https: data:">
<meta name="referrer" content="origin">
<base target="_blank">
<link rel="stylesheet" href="${LEAFLET_CSS}" integrity="${LEAFLET_CSS_SRI}" crossorigin="anonymous">
<style>
  html, body, #map { height: 100%; margin: 0; background: ${Colors.primaryTint}; }
  .leaflet-container { font: 12px/1.4 -apple-system, system-ui, sans-serif; }
  .muhan-pin { position: relative; }
  .muhan-pin span {
    position: absolute; left: 0; top: 0; width: 28px; height: 28px; box-sizing: border-box;
    background: ${Colors.accent}; border: 3px solid #fff; border-radius: 50% 50% 50% 0;
    transform: rotate(-45deg); box-shadow: 0 2px 6px rgba(0,0,0,.35);
  }
  .muhan-pin span::after {
    content: ''; position: absolute; left: 8px; top: 8px; width: 6px; height: 6px; border-radius: 50%; background: #fff;
    margin: -3px 0 0 -3px; left: 50%; top: 50%;
  }
</style>
</head>
<body>
<div id="map"></div>
<script src="${LEAFLET_JS}" integrity="${LEAFLET_JS_SRI}" crossorigin="anonymous"></script>
<script>
(function () {
  var config = ${settings};
  function send(message) {
    var text = JSON.stringify(message);
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(text);
    else if (window.parent !== window) window.parent.postMessage(text, '*');
  }
  if (!window.L) { send({ type: 'error' }); return; }

  var map = L.map('map', { zoomControl: true, attributionControl: true }).setView([config.lat, config.lng], config.zoom);
  map.attributionControl.setPrefix(false);
  var tiles = L.tileLayer(config.tileUrl, { maxZoom: 19, attribution: config.attribution }).addTo(map);
  var failed = 0;
  tiles.on('tileerror', function () { failed += 1; if (failed === 8) send({ type: 'error' }); });

  var icon = L.divIcon({ className: 'muhan-pin', html: '<span></span>', iconSize: [28, 36], iconAnchor: [14, 34] });
  var pin = L.marker([config.lat, config.lng], { draggable: true, icon: icon, title: config.pinLabel, alt: config.pinLabel }).addTo(map);
  var circle = null;

  function moved(latlng) {
    if (circle) { map.removeLayer(circle); circle = null; }
    send({ type: 'move', lat: latlng.lat, lng: latlng.lng });
  }
  pin.on('dragend', function () { moved(pin.getLatLng()); });
  map.on('click', function (event) { pin.setLatLng(event.latlng); moved(event.latlng); });

  function receive(event) {
    if (event.source && event.source !== window.parent) return;
    var data;
    try { data = JSON.parse(event.data); } catch (e) { return; }
    if (!data || data.type !== 'set' || typeof data.lat !== 'number' || typeof data.lng !== 'number') return;
    var latlng = L.latLng(data.lat, data.lng);
    pin.setLatLng(latlng);
    if (circle) { map.removeLayer(circle); circle = null; }
    if (typeof data.accuracy === 'number' && data.accuracy > 0 && data.accuracy < 5000) {
      circle = L.circle(latlng, { radius: data.accuracy, color: '${Colors.primary}', weight: 1, fillOpacity: 0.12, interactive: false }).addTo(map);
    }
    map.setView(latlng, typeof data.zoom === 'number' ? data.zoom : Math.max(map.getZoom(), 15));
  }
  window.addEventListener('message', receive);
  document.addEventListener('message', receive);
  send({ type: 'ready' });
})();
</script>
</body>
</html>`;
}
