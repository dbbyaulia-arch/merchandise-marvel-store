'use client';
import { useRef } from 'react';
import { Box, RotateCcw, Move } from 'lucide-react';

export default function AdminBoxCanvasEditor({
  imageUrl,
  productName,
  productPrice,
  displayZone = 'auto',
  onDisplayZoneChange,
  plinthConfig = { scale: 1, x: 0, y: 0, slot: null },
  onPlinthConfigChange,
}) {
  const stageRef = useRef(null);
  const draggingRef = useRef(false);
  const startPointerRef = useRef({ x: 0, y: 0 });
  const startOffsetRef = useRef({ x: 0, y: 0 });

  const scale = Number(plinthConfig?.scale ?? 1);
  const x = Number(plinthConfig?.x ?? 0);
  const y = Number(plinthConfig?.y ?? 0);
  const slot = plinthConfig?.slot ?? '';

  const updateConfig = (patch) => {
    onPlinthConfigChange?.({
      scale,
      x,
      y,
      slot: slot === '' ? null : Number(slot),
      ...patch,
    });
  };

  const handlePointerDown = (e) => {
    if (!imageUrl) return;
    e.preventDefault();
    draggingRef.current = true;
    startPointerRef.current = { x: e.clientX, y: e.clientY };
    startOffsetRef.current = { x, y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!draggingRef.current) return;
    const dx = Math.round(e.clientX - startPointerRef.current.x);
    const dy = Math.round(e.clientY - startPointerRef.current.y);
    updateConfig({
      x: Math.max(-80, Math.min(80, startOffsetRef.current.x + dx)),
      y: Math.max(-80, Math.min(60, startOffsetRef.current.y + dy)),
    });
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  return (
    <div className="bg-stone-100/90 border border-stone-200/90 rounded-2xl p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-neutral-950 flex items-center gap-1.5">
            <Box className="w-3.5 h-3.5 text-[#C83E37]" />
            ZONA DISPLAY SHOWROOM
          </p>
          <p className="text-[11px] text-stone-600">
            Atur apakah produk digantung di pipa atas atau berdiri di balok
            arsitektur 3D bawah.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-stone-200/80 p-1 text-xs font-semibold">
          {[
            { id: 'auto', label: 'Otomatis' },
            { id: 'rack', label: 'Rak Baju' },
            { id: 'plinth', label: 'Boks Aksesoris' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onDisplayZoneChange?.(opt.id)}
              className={`px-3 py-1.5 rounded-lg transition ${
                displayZone === opt.id
                  ? 'bg-neutral-950 text-white shadow-2xs'
                  : 'text-stone-700 hover:text-neutral-950'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
        {/* Pratinjau Balok Arsitektur 3D Tiga Sisi */}
        <div
          className="relative mx-auto w-60 rounded-xl overflow-hidden border border-stone-300/80 shadow-inner select-none pt-6 px-3 pb-3"
          style={{
            background: 'linear-gradient(180deg, #EEECE6 0%, #E2DFD7 100%)',
          }}
        >
          {/* Ruang Panggung Objek di Atas Balok */}
          <div
            ref={stageRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`relative z-30 h-28 w-full flex flex-col items-center justify-end -mb-3 ${
              imageUrl ? 'cursor-grab active:cursor-grabbing touch-none' : ''
            }`}
          >
            {imageUrl ? (
              <div
                className="flex flex-col items-center pointer-events-none"
                style={{ transform: `translate(${x}px, ${y}px)` }}
              >
                <div className="w-24 h-24 flex items-end justify-center">
                  <img
                    src={imageUrl}
                    alt="Preview Boks"
                    draggable={false}
                    style={{
                      transform: `scale(${scale})`,
                      transformOrigin: 'bottom center',
                    }}
                    className="max-w-full max-h-full object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.16)]"
                  />
                </div>
                {/* Contact Shadow + Cast Shadow Kanan */}
                <div className="relative w-24 h-2.5 -mt-1">
                  <div
                    className="absolute inset-0 translate-x-3 translate-y-0.5 rounded-full blur-[2.5px] opacity-80"
                    style={{
                      background:
                        'radial-gradient(ellipse at center, rgba(18,16,14,0.24) 0%, transparent 80%)',
                    }}
                  />
                  <div
                    className="absolute inset-x-3 inset-y-0.5 rounded-full blur-[1.5px]"
                    style={{
                      background:
                        'radial-gradient(ellipse at center, rgba(12,11,10,0.48) 0%, rgba(12,11,10,0.16) 52%, transparent 78%)',
                    }}
                  />
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-stone-500 font-medium pb-7">
                Pilih foto untuk pratinjau balok
              </p>
            )}
          </div>

          {/* Geometri Balok 3D Tiga Sisi (Atas #FFFFFF, Depan #F5F4F0, Samping Kanan #DFDDD6) */}
          <div className="relative pt-[22px] pr-[28px]">
            {/* Directional Cast Shadow ke Kanan */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-[14px] right-[2px] bottom-[6px] w-[28px] blur-[7px]"
              style={{
                background:
                  'linear-gradient(90deg, rgba(22,20,17,0.2) 0%, transparent 100%)',
              }}
            />

            {/* 1. Bidang Atas (#FFFFFF) */}
            <div
              aria-hidden="true"
              className="absolute top-0 left-0 right-0 h-[22px]"
              style={{
                clipPath:
                  'polygon(28px 0, 100% 0, calc(100% - 28px) 100%, 0 100%)',
                background:
                  'linear-gradient(125deg, #FFFFFF 0%, #FFFFFF 70%, #F7F6F2 100%)',
              }}
            />

            {/* 2. Dinding Ketebalan Samping Kanan (#DFDDD6) */}
            <div
              aria-hidden="true"
              className="absolute top-0 right-0 bottom-0 w-[28px]"
              style={{
                clipPath:
                  'polygon(0 22px, 100% 0, 100% calc(100% - 22px), 0 100%)',
                background:
                  'linear-gradient(180deg, #E5E2DA 0%, #DFDDD6 55%, #D5D2C9 100%)',
              }}
            />

            {/* 3. Dinding Vertikal Depan-Kiri (#F5F4F0) */}
            <div
              className="relative z-10 px-3 pt-3.5 pb-3.5 text-center space-y-0.5"
              style={{
                background:
                  'linear-gradient(172deg, #F6F5F1 0%, #F2F1EC 55%, #EAE8E1 100%)',
              }}
            >
              <p className="text-xs font-bold text-[#C83E37] line-clamp-1">
                {productName || 'Nama Produk'}
              </p>
              <p className="text-[11px] font-extrabold text-neutral-900">
                Rp {Number(productPrice || 0).toLocaleString('id-ID')}
              </p>
              <span className="block text-[8px] leading-none text-neutral-950 pt-0.5">
                ▼
              </span>
              {slot && (
                <p className="text-[9px] font-mono text-stone-500 pt-1">
                  POSISI #{String(slot).padStart(2, '0')}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Kontrol Slider */}
        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-neutral-900 flex items-center gap-1">
              <Move className="w-3.5 h-3.5" /> Penyesuaian Objek di Balok
            </span>
            <button
              type="button"
              onClick={() =>
                onPlinthConfigChange?.({ scale: 1, x: 0, y: 0, slot: null })
              }
              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-lg bg-white border border-stone-300 hover:bg-stone-200/60 text-neutral-700 transition"
            >
              <RotateCcw className="w-3 h-3" /> Reset Posisi
            </button>
          </div>

          <div>
            <div className="flex justify-between font-semibold text-neutral-800 mb-1">
              <span>Ukuran Objek (Skala)</span>
              <span className="font-bold text-neutral-950">
                {Math.round(scale * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={1.7}
              step={0.05}
              value={scale}
              onChange={(e) => updateConfig({ scale: Number(e.target.value) })}
              className="w-full accent-neutral-950 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between font-semibold text-neutral-800 mb-1">
              <span>Tinggi Pijakan (Vertikal Y)</span>
              <span className="font-bold text-neutral-950">{y}px</span>
            </div>
            <input
              type="range"
              min={-80}
              max={60}
              step={1}
              value={y}
              onChange={(e) => updateConfig({ y: Number(e.target.value) })}
              className="w-full accent-neutral-950 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between font-semibold text-neutral-800 mb-1">
              <span>Geser Kiri / Kanan (Horizontal X)</span>
              <span className="font-bold text-neutral-950">{x}px</span>
            </div>
            <input
              type="range"
              min={-80}
              max={80}
              step={1}
              value={x}
              onChange={(e) => updateConfig({ x: Number(e.target.value) })}
              className="w-full accent-neutral-950 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <div>
              <p className="font-semibold text-neutral-800">
                Prioritas Nomor Balok (1–18)
              </p>
              <p className="text-[10px] text-stone-500">
                Kosongkan untuk urutan otomatis
              </p>
            </div>
            <input
              type="text"
              inputMode="numeric"
              placeholder="Auto"
              value={slot}
              onChange={(e) => {
                const raw = e.target.value.replace(/\D/g, '');
                if (!raw) return updateConfig({ slot: null });
                const clamped = Math.max(1, Math.min(18, Number(raw)));
                updateConfig({ slot: clamped });
              }}
              className="w-20 text-center border border-stone-300 bg-white rounded-lg px-2 py-1.5 text-xs font-bold text-neutral-950 focus:outline-none focus:border-neutral-950"
            />
          </div>
        </div>
      </div>
    </div>
  );
}