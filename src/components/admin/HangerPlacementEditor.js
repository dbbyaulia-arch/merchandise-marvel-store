'use client';
import { useRef } from 'react';
import { Move, Wand2, RotateCcw } from 'lucide-react';
import RealWoodenHanger from '@/components/RealWoodenHanger';

export default function HangerPlacementEditor({
  imageUrl,
  fit,
  onChange,
  onReset,
  onAutoTrim,
}) {
  const stageRef = useRef(null);
  const draggingRef = useRef(false);
  const startPointerRef = useRef({ x: 0, y: 0 });
  const startFitRef = useRef({ x: 0, y: 0 });

  const handlePointerDown = (e) => {
    e.preventDefault();
    draggingRef.current = true;
    startPointerRef.current = { x: e.clientX, y: e.clientY };
    startFitRef.current = { x: fit.x, y: fit.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!draggingRef.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const dxPercent = ((e.clientX - startPointerRef.current.x) / rect.width) * 100;
    const dyPercent = ((e.clientY - startPointerRef.current.y) / rect.height) * 100;

    onChange({
      ...fit,
      x: Math.max(-45, Math.min(45, Number((startFitRef.current.x + dxPercent).toFixed(1)))),
      y: Math.max(-45, Math.min(55, Number((startFitRef.current.y + dyPercent).toFixed(1)))),
    });
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  return (
    <div className="bg-stone-100/90 border border-stone-200/90 rounded-2xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-neutral-950 flex items-center gap-1.5">
            <Move className="w-3.5 h-3.5 text-neutral-900" />
            Atur Posisi Baju pada Hanger (Seret Gambar atau Gunakan Slider)
          </p>
          <p className="text-[11px] text-stone-600">
            Kerah baju menutup puncak kayu hanger sehingga kait chrome mencantol pas di pipa.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {onAutoTrim && (
            <button
              type="button"
              onClick={onAutoTrim}
              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white border border-stone-300 hover:bg-neutral-950 hover:text-white text-neutral-800 transition"
            >
              <Wand2 className="w-3 h-3" /> Auto-Pas Kerah
            </button>
          )}
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white border border-stone-300 hover:bg-stone-200/60 text-neutral-700 transition"
          >
            <RotateCcw className="w-3 h-3" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
        <div
          className="relative mx-auto w-48 sm:w-56 rounded-xl overflow-hidden border border-stone-300 shadow-inner select-none"
          style={{
            backgroundColor: '#EAE8E4',
            backgroundImage: 'radial-gradient(#c4bfb6 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
        >
          <div
            className="w-full h-3.5 mt-3 relative z-10"
            style={{
              background:
                'linear-gradient(180deg, #ffffff 0%, #cbd5e1 30%, #64748b 60%, #475569 100%)',
            }}
          />

          <div className="relative flex flex-col items-center -mt-[14px] pb-3">
            <RealWoodenHanger className="w-28 h-auto z-10" />

            <div
              ref={stageRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="relative z-20 -mt-5 w-44 aspect-[4/5] border border-dashed border-neutral-500/70 rounded cursor-grab active:cursor-grabbing touch-none"
              title="Klik & seret untuk menggeser posisi baju"
            >
              <img
                src={imageUrl}
                alt="Preview Posisi Hanger"
                draggable={false}
                style={{
                  transform: `translate(${fit.x}%, ${fit.y}%) scale(${fit.scale / 100})`,
                  transformOrigin: 'top center',
                }}
                className="w-full h-full object-contain object-top pointer-events-none drop-shadow-md"
              />
            </div>
          </div>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <div className="flex justify-between font-semibold text-neutral-800 mb-1">
              <span>Geser Atas / Bawah (Tempel Kerah)</span>
              <span className="text-neutral-950 font-bold">{fit.y}%</span>
            </div>
            <input
              type="range"
              min={-45}
              max={55}
              step={0.5}
              value={fit.y}
              onChange={(e) => onChange({ ...fit, y: Number(e.target.value) })}
              className="w-full accent-neutral-950 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between font-semibold text-neutral-800 mb-1">
              <span>Geser Kiri / Kanan (Tengah Kait)</span>
              <span className="text-neutral-950 font-bold">{fit.x}%</span>
            </div>
            <input
              type="range"
              min={-45}
              max={45}
              step={0.5}
              value={fit.x}
              onChange={(e) => onChange({ ...fit, x: Number(e.target.value) })}
              className="w-full accent-neutral-950 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between font-semibold text-neutral-800 mb-1">
              <span>Lebar &amp; Skala Baju</span>
              <span className="text-neutral-950 font-bold">{fit.scale}%</span>
            </div>
            <input
              type="range"
              min={50}
              max={150}
              step={1}
              value={fit.scale}
              onChange={(e) => onChange({ ...fit, scale: Number(e.target.value) })}
              className="w-full accent-neutral-950 cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
}