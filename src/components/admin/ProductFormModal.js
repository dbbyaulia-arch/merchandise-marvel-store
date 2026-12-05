'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { X, ImagePlus, Video, Wand2 } from 'lucide-react';
import AdminBoxCanvasEditor from '@/components/AdminBoxCanvasEditor';
import VariantStockEditor from '@/components/admin/VariantStockEditor';
import HangerPlacementEditor from '@/components/admin/HangerPlacementEditor';
import {
  CLOTHING_CATEGORIES,
  SHOWCASE_TAGS,
  DEFAULT_PLINTH_CONFIG,
  isPlinthDisplayTarget,
  parseCategoryAndTag,
  formatCategoryWithTag,
  computeSyncedTotalStock,
} from '@/utils/adminConstants';
import {
  trimTransparentBorders,
  bakeAlignedGarmentFile,
  stripBackgroundToPng,
  uploadGalleryFile,
} from '@/utils/adminImageUtils';

export default function ProductFormModal({
  isOpen,
  mode = 'add',
  initialProduct = null,
  onClose,
  onSuccess,
}) {
  const isEdit = mode === 'edit';

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('10');
  const [baseCategory, setBaseCategory] = useState('Kaos');
  const [showcaseTag, setShowcaseTag] = useState('');

  const [sizeStocks, setSizeStocks] = useState([]);
  const [colorStocks, setColorStocks] = useState([]);

  const [autoRemoveBg, setAutoRemoveBg] = useState(true);
  const [removingBg, setRemovingBg] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [hangerFit, setHangerFit] = useState({ x: 0, y: 0, scale: 100 });
  const [displayZone, setDisplayZone] = useState('auto');
  const [plinthConfig, setPlinthConfig] = useState({ ...DEFAULT_PLINTH_CONFIG });

  const [videoFile, setVideoFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    if (isEdit && initialProduct) {
      const { base, tag } = parseCategoryAndTag(initialProduct.category);
      const parsedSizes = Array.isArray(initialProduct.size_stocks)
        ? initialProduct.size_stocks.map((item) => ({
            size: String(item.size || ''),
            stock: Number(item.stock || 0),
          }))
        : [];
      const parsedColors = Array.isArray(initialProduct.color_stocks)
        ? initialProduct.color_stocks.map((item) => ({
            name: String(item.name || ''),
            hex: item.hex || '#171717',
            stock: Number(item.stock || 0),
          }))
        : [];

      setName(initialProduct.name || '');
      setDescription(initialProduct.description || '');
      setPrice(String(initialProduct.price ?? ''));
      setStock(
        computeSyncedTotalStock(
          parsedSizes,
          parsedColors,
          String(initialProduct.stock ?? '0')
        )
      );
      setBaseCategory(base);
      setShowcaseTag(tag);
      setSizeStocks(parsedSizes);
      setColorStocks(parsedColors);
      setImageFile(null);
      setImagePreview(initialProduct.image_url || '');
      setHangerFit({ x: 0, y: 0, scale: 100 });
      setDisplayZone(initialProduct.display_zone || 'auto');
      setPlinthConfig(
        initialProduct.plinth_config && typeof initialProduct.plinth_config === 'object'
          ? {
              scale: Number(initialProduct.plinth_config.scale ?? 1),
              x: Number(initialProduct.plinth_config.x ?? 0),
              y: Number(initialProduct.plinth_config.y ?? 0),
              slot: initialProduct.plinth_config.slot
                ? Number(initialProduct.plinth_config.slot)
                : null,
            }
          : { ...DEFAULT_PLINTH_CONFIG }
      );
      setVideoFile(null);
      setVideoPreview(initialProduct.video_url || '');

      if (initialProduct.image_url) {
        trimTransparentBorders(
          initialProduct.image_url,
          `${initialProduct.name}.png`
        ).then((trimmed) => {
          if (trimmed) {
            setImageFile(trimmed);
            setImagePreview(URL.createObjectURL(trimmed));
          }
        });
      }
    } else {
      setName('');
      setDescription('');
      setPrice('');
      setStock('10');
      setBaseCategory('Kaos');
      setShowcaseTag('');
      setSizeStocks([]);
      setColorStocks([]);
      setImageFile(null);
      setImagePreview('');
      setHangerFit({ x: 0, y: 0, scale: 100 });
      setDisplayZone('auto');
      setPlinthConfig({ ...DEFAULT_PLINTH_CONFIG });
      setVideoFile(null);
      setVideoPreview('');
    }
  }, [isOpen, isEdit, initialProduct]);

  if (!isOpen) return null;

  const handleSizeStocksChange = (updatedSizes) => {
    setSizeStocks(updatedSizes);
    setStock((prev) => computeSyncedTotalStock(updatedSizes, colorStocks, prev));
  };

  const handleColorStocksChange = (updatedColors) => {
    setColorStocks(updatedColors);
    setStock((prev) => computeSyncedTotalStock(sizeStocks, updatedColors, prev));
  };

  const runRemoveBg = async (fileOrUrl, fileName) => {
    setRemovingBg(true);
    try {
      return await stripBackgroundToPng(fileOrUrl, fileName);
    } finally {
      setRemovingBg(false);
    }
  };

  const handleSelectImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const initialUrl = URL.createObjectURL(file);
    setImageFile(file);
    setImagePreview(initialUrl);
    setHangerFit({ x: 0, y: 0, scale: 100 });

    if (autoRemoveBg) {
      const processedFile = await runRemoveBg(file, file.name);
      if (processedFile) {
        setImageFile(processedFile);
        setImagePreview(URL.createObjectURL(processedFile));
      }
    } else if (!isEdit) {
      const trimmed = await trimTransparentBorders(initialUrl, file.name);
      if (trimmed) {
        setImageFile(trimmed);
        setImagePreview(URL.createObjectURL(trimmed));
      }
    }
  };

  const handleManualRemoveBg = async () => {
    const source = imageFile || imagePreview;
    if (!source) return;
    const processedFile = await runRemoveBg(
      source,
      imageFile?.name || name || 'product'
    );
    if (processedFile) {
      setImageFile(processedFile);
      setImagePreview(URL.createObjectURL(processedFile));
      setHangerFit({ x: 0, y: 0, scale: 100 });
    }
  };

  const handleAutoTrim = async () => {
    if (!imagePreview) return;
    const trimmed = await trimTransparentBorders(
      imagePreview,
      imageFile?.name || `${name || 'garment'}.png`
    );
    if (trimmed) {
      setImageFile(trimmed);
      setImagePreview(URL.createObjectURL(trimmed));
      setHangerFit({ x: 0, y: 0, scale: 100 });
    }
  };

  const handleSelectVideo = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoFile(file);
    setVideoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!isEdit && !imageFile) {
      return alert('Silakan pilih foto produk dari galeri terlebih dahulu.');
    }
    if (!price || Number(price) <= 0) {
      return alert('Silakan masukkan angka harga produk yang valid.');
    }

    setSubmitting(true);
    try {
      const isPlinthTarget = isPlinthDisplayTarget(displayZone, baseCategory);
      const isHangerAdjusted =
        hangerFit.x !== 0 || hangerFit.y !== 0 || hangerFit.scale !== 100;

      let finalImageUrl = initialProduct?.image_url || '';
      let finalVideoUrl = isEdit
        ? videoPreview
          ? initialProduct?.video_url
          : null
        : null;

      if (!isEdit || imageFile || (!isPlinthTarget && isHangerAdjusted)) {
        const trimmedFirst = await trimTransparentBorders(
          imagePreview,
          imageFile?.name || `${name}.png`
        );

        let uploadTarget = trimmedFirst || imageFile;
        if (!isPlinthTarget) {
          const sourceForBake = trimmedFirst
            ? URL.createObjectURL(trimmedFirst)
            : imagePreview;
          const fittedFile = await bakeAlignedGarmentFile(
            sourceForBake,
            hangerFit,
            imageFile?.name || `${name}.png`
          );
          if (trimmedFirst) URL.revokeObjectURL(sourceForBake);
          if (fittedFile) uploadTarget = fittedFile;
        }

        if (uploadTarget) {
          finalImageUrl = await uploadGalleryFile(uploadTarget, 'images');
        }
      }

      if (videoFile) {
        finalVideoUrl = await uploadGalleryFile(videoFile, 'videos');
      }

      const combinedCategory = formatCategoryWithTag(baseCategory, showcaseTag);

      const cleanSizeStocks = sizeStocks
        .filter((s) => s.size && s.size.trim())
        .map((s) => ({
          size: s.size.trim(),
          stock: Number(s.stock || 0),
        }));

      const cleanColorStocks = colorStocks
        .filter((c) => c.name && c.name.trim())
        .map((c) => ({
          name: c.name.trim(),
          hex: c.hex || '#171717',
          stock: Number(c.stock || 0),
        }));

      const resolvedTotalStock = Number(
        computeSyncedTotalStock(cleanSizeStocks, cleanColorStocks, stock || '0')
      );

      const payload = {
        name,
        description,
        price: Number(price),
        stock: resolvedTotalStock,
        size_stocks: cleanSizeStocks,
        color_stocks: cleanColorStocks,
        category: combinedCategory,
        image_url: finalImageUrl,
        video_url: finalVideoUrl,
        display_zone: displayZone,
        plinth_config: plinthConfig,
      };

      if (isEdit && initialProduct) {
        const { error } = await supabase
          .from('products')
          .update(payload)
          .eq('id', initialProduct.id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await supabase.from('products').insert([payload]);
        if (error) throw new Error(error.message);
        alert(
          isPlinthTarget
            ? 'Produk berhasil diunggah & ditempatkan di Boks Aksesoris!'
            : 'Produk berhasil diunggah ke katalog & otomatis digantung di rak!'
        );
      }

      onSuccess?.();
      onClose();
    } catch (err) {
      alert(
        isEdit
          ? `Gagal memperbarui produk: ${err.message}`
          : `Gagal mengunggah produk: ${err.message}`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const categoryOptions =
    baseCategory && !CLOTHING_CATEGORIES.includes(baseCategory)
      ? [baseCategory, ...CLOTHING_CATEGORIES]
      : CLOTHING_CATEGORIES;

  const isPlinthMode = isPlinthDisplayTarget(displayZone, baseCategory);
  const hasVariantStocks = sizeStocks.length > 0 || colorStocks.length > 0;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
      <form
        onSubmit={handleSubmit}
        className="bg-[#FAF9F6] text-neutral-950 rounded-2xl border border-stone-200 shadow-2xl max-w-2xl w-full p-6 space-y-4 my-8 max-h-[92vh] overflow-y-auto"
      >
        <div className="flex justify-between items-center border-b border-stone-200 pb-3">
          <h3 className="text-lg font-extrabold text-neutral-950">
            {isEdit ? 'Edit Produk & Pengaturan Display' : 'Tambah Produk Baru'}
          </h3>
          <button type="button" onClick={onClose}>
            <X className="w-5 h-5 text-stone-600 hover:text-neutral-950" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-neutral-800 mb-1">
              Nama Produk
            </label>
            <input
              required
              placeholder="Contoh: Jaket Bomber Marvel Edition"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-stone-300 p-2.5 rounded-xl text-sm font-medium text-neutral-950 placeholder:text-stone-400 bg-white focus:outline-none focus:border-neutral-950"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-neutral-800 mb-1">
                Harga Produk (Rp)
              </label>
              <input
                required
                type="text"
                inputMode="numeric"
                placeholder="Ketik angka harga, misal: 185000"
                value={price}
                onChange={(e) => setPrice(e.target.value.replace(/\D/g, ''))}
                className="w-full border border-stone-300 p-2.5 rounded-xl text-sm font-semibold text-neutral-950 placeholder:text-stone-400 bg-white focus:outline-none focus:border-neutral-950"
              />
              {price && (
                <p className="text-[11px] text-stone-600 mt-1 font-medium">
                  Tampilan harga: <strong>Rp {Number(price).toLocaleString('id-ID')}</strong>
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-800 mb-1">
                Jumlah Stok Total {hasVariantStocks && '(Otomatis dari Varian)'}
              </label>
              <input
                required
                type="text"
                inputMode="numeric"
                readOnly={hasVariantStocks}
                placeholder="Contoh: 10"
                value={stock}
                onChange={(e) => setStock(e.target.value.replace(/\D/g, ''))}
                className={`w-full border border-stone-300 p-2.5 rounded-xl text-sm font-semibold text-neutral-950 placeholder:text-stone-400 focus:outline-none focus:border-neutral-950 ${
                  hasVariantStocks ? 'bg-stone-100 cursor-not-allowed' : 'bg-white'
                }`}
              />
            </div>
          </div>

          <VariantStockEditor
            sizeStocks={sizeStocks}
            onSizeStocksChange={handleSizeStocksChange}
            colorStocks={colorStocks}
            onColorStocksChange={handleColorStocksChange}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-neutral-800 mb-1">
                Jenis Produk (Kategori Utama)
              </label>
              <select
                value={baseCategory}
                onChange={(e) => setBaseCategory(e.target.value)}
                className="w-full border border-stone-300 p-2.5 rounded-xl text-sm font-semibold text-neutral-950 bg-white focus:outline-none focus:border-neutral-950"
              >
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat} className="text-neutral-950 bg-white">
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-800 mb-1">
                Kategori Etalase (Terpopuler / Termurah)
              </label>
              <select
                value={showcaseTag}
                onChange={(e) => setShowcaseTag(e.target.value)}
                className="w-full border border-stone-300 p-2.5 rounded-xl text-sm font-semibold text-neutral-950 bg-white focus:outline-none focus:border-neutral-950"
              >
                {SHOWCASE_TAGS.map((tag) => (
                  <option
                    key={tag.value || 'standard'}
                    value={tag.value}
                    className="text-neutral-950 bg-white"
                  >
                    {tag.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-800 mb-1">
              Deskripsi Produk
            </label>
            <textarea
              required
              placeholder="Deskripsi bahan, ukuran, dan detail produk..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full border border-stone-300 p-2.5 rounded-xl text-sm font-medium text-neutral-950 placeholder:text-stone-400 bg-white focus:outline-none focus:border-neutral-950"
              rows={2}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 bg-stone-100/90 px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs">
          <label className="flex items-center gap-2 cursor-pointer font-medium text-neutral-800">
            <input
              type="checkbox"
              checked={autoRemoveBg}
              onChange={(e) => setAutoRemoveBg(e.target.checked)}
              className="rounded accent-neutral-950"
            />
            <Wand2 className="w-4 h-4 text-neutral-900" />
            <span>Hapus background otomatis &amp; pangkas ruang kosong saat pilih foto</span>
          </label>

          {imagePreview && !removingBg && (
            <button
              type="button"
              onClick={handleManualRemoveBg}
              className="text-neutral-900 underline font-semibold"
            >
              Proses Hapus BG Ulang
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label
            className="border-2 border-dashed border-stone-300 hover:border-neutral-950 rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer transition text-center min-h-[150px]"
            style={{
              backgroundColor: '#f8fafc',
              backgroundImage:
                'linear-gradient(45deg, #e7e5e4 25%, transparent 25%), linear-gradient(-45deg, #e7e5e4 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e7e5e4 75%), linear-gradient(-45deg, transparent 75%, #e7e5e4 75%)',
              backgroundSize: '16px 16px',
              backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
            }}
          >
            <input
              type="file"
              accept="image/*"
              onChange={handleSelectImage}
              className="hidden"
            />
            {removingBg ? (
              <div className="bg-white/95 px-4 py-3 rounded-lg shadow-sm space-y-1">
                <Wand2 className="w-7 h-7 text-neutral-900 mx-auto animate-spin" />
                <p className="text-xs font-bold text-neutral-900">
                  Menghapus background &amp; memangkas pinggiran...
                </p>
              </div>
            ) : imagePreview ? (
              <div className="space-y-2 w-full">
                <img
                  src={imagePreview}
                  alt="Pratinjau Foto"
                  className="h-28 w-full object-contain rounded-lg mx-auto drop-shadow"
                />
                <p className="text-xs text-neutral-900 bg-white/90 py-1 px-2 rounded font-medium inline-block">
                  Klik untuk ganti foto {imageFile?.name ? `(${imageFile.name})` : ''}
                </p>
              </div>
            ) : (
              <div className="space-y-1.5 bg-white/95 px-4 py-3 rounded-lg">
                <ImagePlus className="w-8 h-8 text-neutral-900 mx-auto" />
                <p className="text-sm font-semibold text-neutral-900">
                  Pilih Foto Produk dari Galeri *
                </p>
                <p className="text-xs text-stone-500">Format JPG, PNG, atau WEBP</p>
              </div>
            )}
          </label>

          <label className="border-2 border-dashed border-stone-300 hover:border-neutral-950 bg-white rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer transition text-center min-h-[150px]">
            <input
              type="file"
              accept="video/*"
              onChange={handleSelectVideo}
              className="hidden"
            />
            {videoPreview ? (
              <div className="space-y-2 w-full">
                <video
                  src={videoPreview}
                  controls
                  className="h-28 w-full object-contain rounded-lg bg-black mx-auto"
                />
                <p className="text-xs text-neutral-900 font-medium">
                  Klik untuk ganti video {videoFile?.name ? `(${videoFile.name})` : ''}
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Video className="w-8 h-8 text-neutral-800 mx-auto" />
                <p className="text-sm font-semibold text-neutral-900">
                  Pilih Video Demo dari Galeri (Opsional)
                </p>
                <p className="text-xs text-stone-500">Format MP4 / MOV dari galeri</p>
              </div>
            )}
          </label>
        </div>

        <AdminBoxCanvasEditor
          imageUrl={imagePreview}
          productName={name}
          productPrice={price}
          displayZone={displayZone}
          onDisplayZoneChange={setDisplayZone}
          plinthConfig={plinthConfig}
          onPlinthConfigChange={setPlinthConfig}
        />

        {imagePreview && !removingBg && !isPlinthMode && (
          <HangerPlacementEditor
            imageUrl={imagePreview}
            fit={hangerFit}
            onChange={setHangerFit}
            onReset={() => setHangerFit({ x: 0, y: 0, scale: 100 })}
            onAutoTrim={handleAutoTrim}
          />
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 border border-stone-300 bg-white hover:bg-stone-100 rounded-xl text-sm font-medium text-neutral-800 transition"
          >
            Batal
          </button>
          <button
            disabled={submitting || removingBg}
            className="bg-neutral-950 hover:bg-neutral-800 disabled:bg-stone-400 text-white rounded-xl text-sm font-semibold px-6 py-2.5 transition"
          >
            {removingBg
              ? 'Memproses Transparansi...'
              : submitting
              ? isEdit
                ? 'Menyimpan...'
                : 'Mengunggah ke Cloud...'
              : isEdit
              ? 'Simpan Perubahan'
              : '+ Unggah & Simpan Produk'}
          </button>
        </div>
      </form>
    </div>
  );
}