'use client';
import { useEffect, useRef } from 'react';

export default function TrackingRouteMap({ origin, current, destination, courier }) {
  const mapRef = useRef(null);
  const instanceRef = useRef(null);

  useEffect(() => {
    let isMounted = true;

    const renderRoute = async () => {
      const L = (await import('leaflet')).default;
      if (!isMounted || !mapRef.current) return;

      if (instanceRef.current) {
        instanceRef.current.remove();
        instanceRef.current = null;
      }

      const map = L.map(mapRef.current).setView([current.lat, current.lng], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
      }).addTo(map);

      const makeBadgeIcon = (bg, label) =>
        L.divIcon({
          className: 'route-pin',
          html: `<div style="background:${bg};color:#fff;font-size:10px;font-weight:700;padding:3px 7px;border-radius:999px;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3);white-space:nowrap;">${label}</div>`,
          iconSize: [80, 24],
          iconAnchor: [40, 12],
        });

      L.marker([origin.lat, origin.lng], {
        icon: makeBadgeIcon('#4b5563', 'Gudang Toko'),
      })
        .addTo(map)
        .bindPopup('Gudang Pusat TokoKita');

      L.marker([current.lat, current.lng], {
        icon: makeBadgeIcon('#2563eb', `Kurir ${courier || ''}`),
      })
        .addTo(map)
        .bindPopup('Posisi Paket Saat Ini');

      L.marker([destination.lat, destination.lng], {
        icon: makeBadgeIcon('#059669', 'Tujuan Anda'),
      })
        .addTo(map)
        .bindPopup('Alamat Penerima');

      // Garis jalur yang sudah ditempuh (hijau) & sisa perjalanan (biru putus-putus)
      L.polyline(
        [
          [origin.lat, origin.lng],
          [current.lat, current.lng],
        ],
        { color: '#059669', weight: 4 }
      ).addTo(map);

      L.polyline(
        [
          [current.lat, current.lng],
          [destination.lat, destination.lng],
        ],
        { color: '#2563eb', weight: 3, dashArray: '6, 8' }
      ).addTo(map);

      const bounds = L.latLngBounds([
        [origin.lat, origin.lng],
        [current.lat, current.lng],
        [destination.lat, destination.lng],
      ]);
      map.fitBounds(bounds, { padding: [35, 35] });

      instanceRef.current = map;
    };

    renderRoute();

    return () => {
      isMounted = false;
      if (instanceRef.current) {
        instanceRef.current.remove();
        instanceRef.current = null;
      }
    };
  }, [origin, current, destination, courier]);

  return (
    <div
      ref={mapRef}
      className="w-full h-48 rounded-xl border border-gray-200 overflow-hidden z-0"
    />
  );
}