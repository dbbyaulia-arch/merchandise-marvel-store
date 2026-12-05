'use client';
import { useState } from 'react';
import { X, Ruler, Palette } from 'lucide-react';
import { PRESET_SIZES, PRESET_COLORS } from '@/utils/adminConstants';

export default function VariantStockEditor({
  sizeStocks = [],
  onSizeStocksChange,
  colorStocks = [],
  onColorStocksChange,
}) {
  const [customSizeInput, setCustomSizeInput] = useState('');
  const [customColorName, setCustomColorName] = useState('');
  const [customColorHex, setCustomColorHex] = useState('#171717');

  const totalSizeStock = sizeStocks.reduce((sum, s) => sum + Number(s.stock || 0), 0);
  const totalColorStock = colorStocks.reduce((sum, c) => sum + Number(c.stock || 0), 0);

  const handleTogglePresetSize = (sizeLabel) => {
    const exists = sizeStocks.some(
      (s) => s.size.trim().toLowerCase() === sizeLabel.toLowerCase()
    );
    if (exists) {
      onSizeStocksChange(
        sizeStocks.filter((s) => s.size.trim().toLowerCase() !== sizeLabel.toLowerCase())
      );
    } else {
      onSizeStocksChange([...sizeStocks, { size: sizeLabel, stock: 1 }]);
    }
  };

  const handleAddCustomSize = () => {
    const clean = customSizeInput.trim();
    if (!clean) return;
    const exists = sizeStocks.some(
      (s) => s.size.trim().toLowerCase() === clean.toLowerCase()
    );
    if (exists) {
      alert(`Ukuran "${clean}" sudah ada dalam daftar.`);
      return;
    }
    onSizeStocksChange([...sizeStocks, { size: clean, stock: 1 }]);
    setCustomSizeInput('');
  };

  const handleUpdateSizeItem = (index, field, value) => {
    const next = sizeStocks.map((item, idx) => {
      if (idx !== index) return item;
      if (field === 'stock') {
        const numeric = Number(String(value).replace(/\D/g, '') || 0);
        return { ...item, stock: numeric };
      }
      return { ...item, [field]: value };
    });
    onSizeStocksChange(next);
  };

  const handleRemoveSizeItem = (index) => {
    onSizeStocksChange(sizeStocks.filter((_, idx) => idx !== index));
  };

  const handleAddPresetColor = (preset) => {
    const exists = colorStocks.some(
      (c) => c.name.trim().toLowerCase() === preset.name.toLowerCase()
    );
    if (exists) {
      onColorStocksChange(
        colorStocks.filter((c) => c.name.trim().toLowerCase() !== preset.name.toLowerCase())
      );
    } else {
      onColorStocksChange([
        ...colorStocks,
        { name: preset.name, hex: preset.hex, stock: 1 },
      ]);
    }
  };

  const handleAddCustomColor = () => {
    const cleanName = customColorName.trim();
    if (!cleanName) return;
    const exists = colorStocks.some(
      (c) => c.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (exists) {
      alert(`Warna "${cleanName}" sudah ada dalam daftar.`);
      return;
    }
    onColorStocksChange([
      ...colorStocks,
      { name: cleanName, hex: customColorHex || '#171717', stock: 1 },
    ]);
    setCustomColorName('');
  };

  const handleUpdateColorItem = (index, field, value) => {
    const next = colorStocks.map((item, idx) => {
      if (idx !== index) return item;
      if (field === 'stock') {
        const numeric = Number(String(value).replace(/\D/g, '') || 0);
        return { ...item, stock: numeric };
      }
      return { ...item, [field]: value };
    });
    onColorStocksChange(next);
  };

  const handleRemoveColorItem = (index) => {
    onColorStocksChange(colorStocks.filter((_, idx) => idx !== index));
  };

  return (
    <div className="bg-stone-100/90 border border-stone-200/90 rounded-2xl p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200/80 pb-2.5">
        <div>
          <p className="text-xs font-extrabold text-neutral-950 uppercase tracking-wide">
            Detail Stok per Ukuran &amp; Warna
          </p>
          <p className="text-[11px] text-stone-600">
            Atur ketersediaan tiap ukuran dan varian warna. Total stok produk otomatis menyesuaikan.
          </p>
        </div>

        {(sizeStocks.length > 0 || colorStocks.length > 0) && (
          <div className="flex items-center gap-2 text-[11px] font-bold">
            {sizeStocks.length > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-white border border-stone-300 text-neutral-800">
                Total Ukuran: {totalSizeStock}
              </span>
            )}
            {colorStocks.length > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-white border border-stone-300 text-neutral-800">
                Total Warna: {totalColorStock}
              </span>
            )}
          </div>
        )}
      </div>

      {/* BAGIAN 1: STOK PER UKURAN */}
      <div className="space-y-2.5">
        <label className="flex items-center gap-1.5 text-xs font-bold text-neutral-900">
          <Ruler className="w-3.5 h-3.5 text-neutral-800" />
          <span>Varian Ukuran &amp; Stok</span>
        </label>

        <div className="flex flex-wrap gap-1.5">
          {PRESET_SIZES.map((sz) => {
            const active = sizeStocks.some(
              (s) => s.size.trim().toLowerCase() === sz.toLowerCase()
            );
            return (
              <button
                key={sz}
                type="button"
                onClick={() => handleTogglePresetSize(sz)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                  active
                    ? 'bg-neutral-950 text-white border-neutral-950'
                    : 'bg-white text-neutral-700 border-stone-300 hover:border-neutral-950'
                }`}
              >
                {active ? `✓ ${sz}` : `+ ${sz}`}
              </button>
            );
          })}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Ukuran lain (misal: 30, 42, Kids 7Y)..."
            value={customSizeInput}
            onChange={(e) => setCustomSizeInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustomSize();
              }
            }}
            className="flex-1 border border-stone-300 bg-white text-neutral-950 placeholder:text-stone-400 px-3 py-1.5 rounded-xl text-xs font-medium focus:outline-none focus:border-neutral-950"
          />
          <button
            type="button"
            onClick={handleAddCustomSize}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-neutral-950 hover:text-white text-neutral-900 border border-stone-300 text-xs font-semibold transition"
          >
            + Ukuran
          </button>
        </div>

        {sizeStocks.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            {sizeStocks.map((item, idx) => (
              <div
                key={`${item.size}-${idx}`}
                className="flex items-center justify-between gap-2 bg-white border border-stone-300/90 rounded-xl px-3 py-2"
              >
                <input
                  type="text"
                  value={item.size}
                  onChange={(e) => handleUpdateSizeItem(idx, 'size', e.target.value)}
                  className="w-20 text-xs font-extrabold text-neutral-950 bg-stone-100 px-2 py-1 rounded-lg border border-stone-200 focus:outline-none focus:border-neutral-950"
                />

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-stone-500 font-medium">Stok:</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={item.stock}
                    onChange={(e) => handleUpdateSizeItem(idx, 'stock', e.target.value)}
                    className="w-16 text-center border border-stone-300 rounded-lg py-1 text-xs font-bold text-neutral-950 bg-white focus:outline-none focus:border-neutral-950"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveSizeItem(idx)}
                    title="Hapus ukuran ini"
                    className="p-1 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* BAGIAN 2: STOK PER WARNA */}
      <div className="space-y-2.5 pt-3 border-t border-stone-200/80">
        <label className="flex items-center gap-1.5 text-xs font-bold text-neutral-900">
          <Palette className="w-3.5 h-3.5 text-neutral-800" />
          <span>Varian Warna &amp; Stok</span>
        </label>

        <div className="flex flex-wrap gap-1.5">
          {PRESET_COLORS.map((clr) => {
            const active = colorStocks.some(
              (c) => c.name.trim().toLowerCase() === clr.name.toLowerCase()
            );
            return (
              <button
                key={clr.name}
                type="button"
                onClick={() => handleAddPresetColor(clr)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                  active
                    ? 'bg-neutral-950 text-white border-neutral-950'
                    : 'bg-white text-neutral-700 border-stone-300 hover:border-neutral-950'
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full border border-stone-400/70 shrink-0"
                  style={{ backgroundColor: clr.hex }}
                />
                <span>{clr.name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="color"
            value={customColorHex}
            onChange={(e) => setCustomColorHex(e.target.value)}
            title="Pilih kode warna"
            className="w-9 h-8 p-0.5 rounded-xl border border-stone-300 bg-white cursor-pointer shrink-0"
          />
          <input
            type="text"
            placeholder="Nama warna lain (misal: Merah Maroon, Cream)..."
            value={customColorName}
            onChange={(e) => setCustomColorName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustomColor();
              }
            }}
            className="flex-1 border border-stone-300 bg-white text-neutral-950 placeholder:text-stone-400 px-3 py-1.5 rounded-xl text-xs font-medium focus:outline-none focus:border-neutral-950"
          />
          <button
            type="button"
            onClick={handleAddCustomColor}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-neutral-950 hover:text-white text-neutral-900 border border-stone-300 text-xs font-semibold transition shrink-0"
          >
            + Warna
          </button>
        </div>

        {colorStocks.length > 0 && (
          <div className="space-y-2 pt-1">
            {colorStocks.map((item, idx) => (
              <div
                key={`${item.name}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-2 bg-white border border-stone-300/90 rounded-xl px-3 py-2"
              >
                <div className="flex items-center gap-2 flex-1 min-w-[150px]">
                  <input
                    type="color"
                    value={item.hex || '#171717'}
                    onChange={(e) => handleUpdateColorItem(idx, 'hex', e.target.value)}
                    className="w-7 h-7 p-0.5 rounded-lg border border-stone-300 bg-white cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => handleUpdateColorItem(idx, 'name', e.target.value)}
                    placeholder="Nama warna"
                    className="w-full text-xs font-bold text-neutral-950 bg-stone-50 px-2.5 py-1 rounded-lg border border-stone-200 focus:outline-none focus:border-neutral-950"
                  />
                </div>

                <div className="flex items-center gap-1.5 ml-auto">
                  <span className="text-[11px] text-stone-500 font-medium">Stok:</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={item.stock}
                    onChange={(e) => handleUpdateColorItem(idx, 'stock', e.target.value)}
                    className="w-16 text-center border border-stone-300 rounded-lg py-1 text-xs font-bold text-neutral-950 bg-white focus:outline-none focus:border-neutral-950"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveColorItem(idx)}
                    title="Hapus warna ini"
                    className="p-1 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}