'use client';
import { useEffect, useRef, useState } from 'react';
import { MapPin, Navigation, Search } from 'lucide-react';

export default function CheckoutPinMap({ lat, lng, onLocationSelect }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);

  const reverseGeocode = async (latitude, longitude) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
      );
      const data = await res.json();
      onLocationSelect({
        lat: latitude,
        lng: longitude,
        addressText: data?.display_name || '',
      });
    } catch {
      onLocationSelect({ lat: latitude, lng: longitude, addressText: '' });
    }
  };

  useEffect(() => {
    let isMounted = true;

    const initMap = async () => {
      const L = (await import('leaflet')).default;
      if (!isMounted || !mapContainerRef.current || mapInstanceRef.current) return;

      const map = L.map(mapContainerRef.current).setView([lat, lng], 14);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
      }).addTo(map);

      const pinIcon = L.divIcon({
        className: 'custom-pin',
        html: `<div style="background:#2563eb;width:28px;height:28px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 28],
      });

      const marker = L.marker([lat, lng], { draggable: true, icon: pinIcon }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        reverseGeocode(pos.lat, pos.lng);
      });

      map.on('click', (e) => {
        marker.setLatLng(e.latlng);
        reverseGeocode(e.latlng.lat, e.latlng.lng);
      });

      mapInstanceRef.current = map;
      markerRef.current = marker;
    };

    initMap();

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  const movePinTo = (newLat, newLng, shouldReverse = true) => {
    if (mapInstanceRef.current && markerRef.current) {
      mapInstanceRef.current.setView([newLat, newLng], 15);
      markerRef.current.setLatLng([newLat, newLng]);
    }
    if (shouldReverse) {
      reverseGeocode(newLat, newLng);
    }
  };

  const handleSearchLocation = async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          searchQuery
        )}&limit=1`
      );
      const results = await res.json();
      if (results?.[0]) {
        const foundLat = parseFloat(results[0].lat);
        const foundLng = parseFloat(results[0].lon);
        movePinTo(foundLat, foundLng, false);
        onLocationSelect({
          lat: foundLat,
          lng: foundLng,
          addressText: results[0].display_name,
        });
      } else {
        alert('Lokasi tidak ditemukan. Coba ketik nama kecamatan atau kota.');
      }
    } finally {
      setSearching(false);
    }
  };

  const handleUseCurrentGPS = () => {
    if (!navigator.geolocation) {
      return alert('Browser Anda tidak mendukung deteksi lokasi GPS.');
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        movePinTo(pos.coords.latitude, pos.coords.longitude, true);
      },
      () => alert('Gagal mengambil lokasi GPS. Pastikan izin lokasi browser aktif.')
    );
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
          <input
            type="text"
            placeholder="Cari jalan, kelurahan, atau kota..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSearchLocation();
              }
            }}
            className="w-full pl-9 pr-3 py-2 border rounded-lg text-xs"
          />
        </div>
        <button
          type="button"
          onClick={handleSearchLocation}
          disabled={searching}
          className="bg-gray-800 hover:bg-gray-900 text-white px-3 py-2 rounded-lg text-xs font-semibold"
        >
          {searching ? 'Mencari...' : 'Cari di Peta'}
        </button>
        <button
          type="button"
          onClick={handleUseCurrentGPS}
          className="bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1"
        >
          <Navigation className="w-3.5 h-3.5" /> Lokasi Saya
        </button>
      </div>

      <div
        ref={mapContainerRef}
        className="w-full h-56 rounded-xl border border-gray-300 overflow-hidden z-0"
      />

      <p className="text-[11px] text-gray-500 flex items-center gap-1">
        <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
        Klik peta atau geser pin biru untuk menentukan titik pengantaran kurir ({lat.toFixed(5)},{' '}
        {lng.toFixed(5)}).
      </p>
    </div>
  );
}