import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { compactPrice, coordinates, propertyKey } from '../utils/property';

const CALIFORNIA = [36.7, -119.4];

// Price pins for the listings currently on the page. The map is created only once its
// container has a size, so it costs nothing while hidden behind the list on small screens.
export default function SearchMap({ properties, activeKey, selectedKey, onSelect }) {
  const container = useRef(null);
  const map = useRef(null);
  const markers = useRef(new Map());
  const select = useRef(onSelect);
  const [mapVersion, setMapVersion] = useState(0);
  useEffect(() => { select.current = onSelect; }, [onSelect]);

  useEffect(() => {
    const node = container.current;
    if (!node || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => {
      if (!node.clientWidth || !node.clientHeight) return;
      if (map.current) { map.current.invalidateSize(); return; }
      map.current = L.map(node, { zoomControl: false, zoomSnap: 0.5, minZoom: 5 }).setView(CALIFORNIA, 6);
      L.control.zoom({ position: 'topright' }).addTo(map.current);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map.current);
      map.current.on('click', () => select.current?.(null));
      setMapVersion(version => version + 1);
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    if (!map.current) return undefined;
    const layer = L.layerGroup().addTo(map.current);
    const points = [];
    const placed = new Map();
    for (const property of properties) {
      const point = coordinates(property);
      if (!point) continue;
      const key = propertyKey(property);
      // compactPrice only ever returns digits, "$", ".", "K", "M" or "Ask", so it is safe as markup.
      const price = compactPrice(property.L_SystemPrice);
      const marker = L.marker(point, {
        icon: L.divIcon({ className: 'map-pin-anchor', html: `<span class="map-pin">${price}<span class="map-pin-on" aria-hidden="true">${price}</span></span>`, iconSize: [0, 0] }),
        title: `${price}, ${property.L_Address || 'address unavailable'}`,
        riseOnHover: true,
      });
      marker.on('click', event => { L.DomEvent.stopPropagation(event); select.current?.(key); });
      marker.addTo(layer);
      // Leaflet makes the pin a focusable button but only answers the mouse; answer the keyboard too.
      marker.getElement()?.addEventListener('keydown', event => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        select.current?.(key);
      });
      placed.set(key, marker);
      points.push(point);
    }
    markers.current = placed;
    if (points.length) map.current.fitBounds(L.latLngBounds(points), { padding: [56, 56], maxZoom: 14, animate: false });
    return () => { layer.remove(); markers.current = new Map(); };
  }, [properties, mapVersion]);

  useEffect(() => {
    markers.current.forEach((marker, key) => {
      const on = key === activeKey || key === selectedKey;
      marker.getElement()?.firstElementChild?.classList.toggle('is-active', on);
      marker.setZIndexOffset(on ? 1000 : 0);
    });
  }, [activeKey, selectedKey, properties, mapVersion]);

  return <div ref={container} className="search-map" />;
}
