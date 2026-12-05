'use client';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

function HangTagDropdown({ prefix, options, value, onChange }) {
  const [open, setOpen] = useState(false);
  const tagRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (tagRef.current && !tagRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={tagRef} className="relative select-none">
      {/* Kartu Label Kertas Hang-Tag */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className={`group relative w-32 sm:w-36 pt-3 pb-3 px-3 bg-[#FAF9F6] hover:bg-white border border-stone-300/90 shadow-[0_6px_16px_rgba(15,23,42,0.08)] transition-all duration-200 flex flex-col items-center text-center cursor-pointer ${
          open ? 'rounded-t-xl rounded-b-none border-b-stone-200' : 'rounded-xl hover:-translate-y-0.5'
        }`}
        style={{
          clipPath:
            'polygon(14% 0%, 86% 0%, 100% 14%, 100% 100%, 0% 100%, 0% 14%)',
        }}
      >
        {/* Benang Tipis di Atas Lubang */}
        <span className="w-[1.5px] h-2 bg-stone-400/80 -mt-3 mb-0.5" />

        {/* Lubang Eyelet Hang-Tag */}
        <span className="w-3 h-3 rounded-full bg-[#EAE8E4] border-2 border-stone-300 shadow-inner mb-2" />

        {/* Tipografi Monospace ala Label Pakaian */}
        <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-stone-500 leading-tight">
          {prefix} //
        </span>
        <span className="mt-0.5 font-mono text-xs font-extrabold tracking-wider uppercase text-neutral-900 flex items-center justify-center gap-1">
          <span>{value}</span>
          <ChevronDown
            className={`w-3 h-3 text-stone-500 transition-transform duration-200 ${
              open ? 'rotate-180 text-orange-500' : ''
            }`}
          />
        </span>
      </button>

      {/* Slip Daftar Pilihan yang Keluar dari Bawah Hang-Tag */}
      {open && (
        <div className="absolute left-0 right-0 top-full z-50 bg-[#F4F3EF] border-x border-b border-stone-300/90 rounded-b-xl shadow-[0_14px_24px_rgba(15,23,42,0.14)] py-1.5 overflow-hidden">
          {options.map((option) => {
            const isActive = option === value;
            return (
              <button
                key={option}
                type="button"
                onClick={() => {
                  onChange(option);
                  setOpen(false);
                }}
                className={`w-full px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition ${
                  isActive
                    ? 'font-extrabold text-neutral-950 bg-white/80'
                    : 'font-medium text-stone-600 hover:text-neutral-950 hover:bg-white/50'
                }`}
              >
                {isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-500 shrink-0" />
                )}
                <span>{option}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function TactileFilterRoller({
  selectedCategory = 'Semua',
  sortBy = 'Terpopuler',
  onFilterChange,
}) {
  const categories = ['Semua', 'Kaos', 'Kemeja', 'Sweater', 'Hoodie', 'Jaket', 'Celana'];
  const sortOptions = ['Terpopuler', 'Trending', 'Terlaris', 'Termurah', 'Termahal'];

  return (
    <div className="flex items-start justify-center gap-3 sm:gap-4 z-30">
      <HangTagDropdown
        prefix="KAT"
        options={categories}
        value={selectedCategory}
        onChange={(nextCat) =>
          onFilterChange?.({ category: nextCat, sort: sortBy })
        }
      />
      <HangTagDropdown
        prefix="URUT"
        options={sortOptions}
        value={sortBy}
        onChange={(nextSort) =>
          onFilterChange?.({ category: selectedCategory, sort: nextSort })
        }
      />
    </div>
  );
}