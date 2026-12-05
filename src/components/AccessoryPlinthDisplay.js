'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  Heart,
  ShoppingBag,
  X,
  Play,
  Eye,
  Ruler,
  Palette,
} from 'lucide-react';

const TOTAL_COLUMNS = 6;
const VISIBLE_ROWS = 3;
const TOTAL_SLOTS = TOTAL_COLUMNS * VISIBLE_ROWS; // 18 balok penuh

// Konfigurasi 6 kolom undakan balok 3D:
// Total (topShift + wallHeights[0] + wallHeights[1] + wallHeights[2]) = 160 unit di semua kolom
// sehingga garis bawah baris ke-3 rata lurus 100% dan menapak lantai, sementara undakan atas menanjak.
const COLUMN_LAYOUTS = [
  {
    colIndex: 0,
    topShiftClass: 'lg:mt-20', // 20
    wallHeights: ['h-44', 'h-44', 'h-52'], // 44 + 44 + 52 = 140 (+20 = 160)
    triangleStyle: 'corner', // ◢
  },
  {
    colIndex: 1,
    topShiftClass: 'lg:mt-8', // 8
    wallHeights: ['h-52', 'h-44', 'h-56'], // 52 + 44 + 56 = 152 (+8 = 160)
    triangleStyle: 'down', // ▼
  },
  {
    colIndex: 2,
    topShiftClass: 'lg:mt-24', // 24
    wallHeights: ['h-44', 'h-48', 'h-44'], // 44 + 48 + 44 = 136 (+24 = 160)
    triangleStyle: 'down', // ▼
  },
  {
    colIndex: 3,
    topShiftClass: 'lg:mt-12', // 12
    wallHeights: ['h-48', 'h-48', 'h-52'], // 48 + 48 + 52 = 148 (+12 = 160)
    triangleStyle: 'corner', // ◢
  },
  {
    colIndex: 4,
    topShiftClass: 'lg:mt-0', // 0 (Puncak Tanjakan)
    wallHeights: ['h-52', 'h-48', 'h-60'], // 52 + 48 + 60 = 160 (+0 = 160)
    triangleStyle: 'down', // ▼
  },
  {
    colIndex: 5,
    topShiftClass: 'lg:mt-16', // 16
    wallHeights: ['h-48', 'h-44', 'h-52'], // 48 + 44 + 52 = 144 (+16 = 160)
    triangleStyle: 'corner', // ◢
  },
];

function ObliquePlinthCube({
  product,
  wallHeightClass,
  tierZClass,
  isBottomRow = false,
  triangleStyle = 'down',
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
  onSelectProduct,
}) {
  const cfg = product?.plinth_config || {};
  const scale = Number(cfg.scale ?? 1);
  const offsetX = Number(cfg.x ?? 0);
  const offsetY = Number(cfg.y ?? 0);

  return (
    <div
      className={`relative ${tierZClass} pt-[24px] pr-[30px] select-none group`}
    >
      {/* BAYANGAN JATUH KE KANAN-BAWAH */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[18px] right-[2px] bottom-[4px] w-[36px] blur-[10px] opacity-90 transition-opacity duration-300"
        style={{
          background:
            'linear-gradient(90deg, rgba(22, 20, 17, 0.22) 0%, rgba(22, 20, 17, 0.08) 55%, rgba(22, 20, 17, 0) 100%)',
        }}
      />

      {/* Bayangan Dasar / Contact Shadow di Lantai untuk Balok Baris Paling Bawah */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-1 ${
          isBottomRow
            ? '-bottom-2.5 h-6 blur-[9px] opacity-95'
            : '-bottom-2 h-5 blur-[8px] opacity-80'
        }`}
        style={{
          background: isBottomRow
            ? 'radial-gradient(ellipse at center, rgba(18, 16, 14, 0.28) 0%, rgba(18, 16, 14, 0.1) 55%, transparent 80%)'
            : 'radial-gradient(ellipse at center, rgba(22, 20, 17, 0.18) 0%, transparent 75%)',
        }}
      />

      {/* 1. BIDANG ATAS HORIZONTAL (#FFFFFF) — PIJAKAN OBJEK */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 right-0 h-[24px]"
        style={{
          clipPath: 'polygon(30px 0, 100% 0, calc(100% - 30px) 100%, 0 100%)',
          background:
            'linear-gradient(125deg, #FFFFFF 0%, #FFFFFF 70%, #F7F6F2 100%)',
        }}
      />

      {/* Garis Pantulan Cahaya pada Rusuk Atas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[24px] left-0 right-[30px] h-[1px] bg-white z-20"
      />

      {/* 2. DINDING KETEBALAN SAMPING KANAN (#DFDDD6) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 bottom-0 w-[30px]"
        style={{
          clipPath:
            'polygon(0 24px, 100% 0, 100% calc(100% - 24px), 0 100%)',
          background:
            'linear-gradient(180deg, #E3E0D7 0%, #DCD9D0 55%, #D1CEC4 100%)',
        }}
      />

      {/* PRODUK BERDIRI DI ATAS BIDANG PUTIH (#FFFFFF) + CONTACT SHADOW */}
      {product && (
        <div
          onClick={() => onSelectProduct(product)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectProduct(product);
            }
          }}
          className="absolute -top-[102px] sm:-top-[110px] left-[15px] right-[15px] z-30 h-[120px] sm:h-[128px] flex flex-col items-center justify-end cursor-pointer focus:outline-none"
          style={{
            transform: `translate(${offsetX}px, ${offsetY}px)`,
          }}
        >
          {/* Gambar Produk */}
          <div className="relative z-20 w-26 h-26 sm:w-30 sm:h-30 flex items-end justify-center transition-transform duration-300 ease-out group-hover:-translate-y-2">
            <img
              src={product.image_url}
              alt={product.name}
              draggable={false}
              style={{
                transform: `scale(${scale})`,
                transformOrigin: 'bottom center',
              }}
              className="max-w-full max-h-full object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.14)]"
            />
          </div>

          {/* Dark Contact Shadow + Directional Cast Shadow ke Kanan */}
          <div className="relative z-10 w-24 h-3 -mt-1.5 pointer-events-none">
            <div
              className="absolute inset-0 translate-x-3 translate-y-0.5 rounded-full blur-[3px] opacity-80 transition-all duration-300 group-hover:opacity-40 group-hover:scale-90"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(18,16,14,0.24) 0%, rgba(18,16,14,0.08) 58%, transparent 82%)',
              }}
            />
            <div
              className="absolute inset-x-3.5 inset-y-0.5 rounded-full blur-[1.5px] transition-all duration-300 group-hover:opacity-50 group-hover:scale-75"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(12,11,10,0.48) 0%, rgba(12,11,10,0.16) 52%, transparent 78%)',
              }}
            />
          </div>
        </div>
      )}

      {/* Tombol Cepat Hover (Wishlist & Keranjang) */}
      {product && (
        <div className="absolute -top-[100px] right-[34px] z-40 flex items-center gap-1.5 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(product.id);
            }}
            title="Simpan ke Wishlist"
            className="w-7 h-7 rounded-full bg-white/95 hover:bg-white shadow-sm flex items-center justify-center transition"
          >
            <Heart
              className={`w-3.5 h-3.5 ${
                isWishlisted ? 'fill-red-500 text-red-500' : 'text-neutral-700'
              }`}
            />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAddToCart(product);
            }}
            disabled={product.stock <= 0}
            title={product.stock > 0 ? 'Tambah ke Keranjang' : 'Stok Habis'}
            className="w-7 h-7 rounded-full bg-neutral-950 hover:bg-neutral-800 disabled:bg-stone-300 text-white shadow-sm flex items-center justify-center transition"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 3. DINDING VERTIKAL DEPAN-KIRI (#F5F4F0) */}
      <div
        onClick={() => product && onSelectProduct(product)}
        className={`relative z-10 ${wallHeightClass} w-full px-3.5 pt-5 pb-4 flex flex-col items-center justify-start text-center transition-colors ${
          product ? 'cursor-pointer' : ''
        }`}
        style={{
          background:
            'linear-gradient(172deg, #F8F7F4 0%, #F1F0EB 52%, #E6E4DC 100%)',
        }}
      >
        {product && (
          <div className="space-y-1 max-w-[155px]">
            <p className="text-xs font-bold leading-snug text-[#C83E37] group-hover:text-[#9F2923] transition-colors line-clamp-2">
              {product.name}
            </p>
            <p className="text-[11px] font-extrabold tracking-tight text-neutral-900">
              Rp {Number(product.price).toLocaleString('id-ID')}
            </p>
            <span
              aria-hidden="true"
              className="inline-block text-[8px] leading-none text-neutral-950 pt-0.5 transition-transform duration-200 group-hover:translate-y-0.5"
            >
              {triangleStyle === 'corner' ? '◢' : '▼'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AccessoryPlinthDisplay({
  accessories = [],
  wishlist = [],
  onToggleWishlist,
  onAddToCart,
}) {
  const [selectedFilter, setSelectedFilter] = useState('Semua');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [modalSize, setModalSize] = useState('');
  const [modalColor, setModalColor] = useState('');
  const [isDropped, setIsDropped] = useState(false);

  const gridRef = useRef(null);
  const lastScrollYRef = useRef(0);

  // Kunci scroll halaman & dukung tombol Escape saat modal terbuka
  useEffect(() => {
    if (!selectedProduct) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedProduct(null);
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedProduct]);

  // Reset pilihan varian otomatis saat membuka produk baru di modal
  useEffect(() => {
    if (!selectedProduct) {
      setModalSize('');
      setModalColor('');
      return;
    }

    const sizes = Array.isArray(selectedProduct.size_stocks)
      ? selectedProduct.size_stocks.filter((s) => s && String(s.size || '').trim())
      : [];
    const colors = Array.isArray(selectedProduct.color_stocks)
      ? selectedProduct.color_stocks.filter((c) => c && String(c.name || '').trim())
      : [];

    if (sizes.length > 0) {
      const avail = sizes.find((s) => Number(s.stock || 0) > 0);
      setModalSize(avail ? avail.size : sizes[0].size);
    } else {
      setModalSize('');
    }

    if (colors.length > 0) {
      const availClr = colors.find((c) => Number(c.stock || 0) > 0);
      setModalColor(availClr ? availClr.name : colors[0].name);
    } else {
      setModalColor('');
    }
  }, [selectedProduct]);

  // Motion scroll: jatuh dari posisi agak ke atas dengan pace slow saat scroll turun, stay saat scroll naik, dan reset saat kembali ke rak baju atas
  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;

    lastScrollYRef.current = window.scrollY;

    const handleScroll = () => {
      const currentY = window.scrollY;
      const scrollingDown = currentY >= lastScrollYRef.current;
      lastScrollYRef.current = currentY;

      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;

      if (scrollingDown && rect.top < vh * 0.78 && rect.bottom > 0) {
        setIsDropped(true);
      }

      if (!scrollingDown && rect.top >= vh * 0.98) {
        setIsDropped(false);
      }
    };

    const initialRect = el.getBoundingClientRect();
    if (initialRect.top < window.innerHeight * 0.78) {
      setIsDropped(true);
    }

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const filteredAccessories = useMemo(() => {
    let list = [...accessories];
    if (selectedFilter === 'Aksesoris') {
      list = list.filter((p) =>
        (p.category || '').toLowerCase().includes('aksesoris')
      );
    } else if (selectedFilter === 'Koleksi') {
      list = list.filter((p) =>
        (p.category || '').toLowerCase().includes('koleksi')
      );
    } else if (selectedFilter === 'Termurah') {
      list.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (selectedFilter === 'Terpopuler') {
      list.sort(
        (a, b) =>
          Number(String(b.category || '').toLowerCase().includes('terpopuler')) -
          Number(String(a.category || '').toLowerCase().includes('terpopuler'))
      );
    }
    return list;
  }, [accessories, selectedFilter]);

  // Pemetaan 18 slot balok penuh (6 kolom x 3 baris)
  const slots = useMemo(() => {
    const arranged = Array(TOTAL_SLOTS).fill(null);
    const unslotted = [];

    filteredAccessories.forEach((item) => {
      const requestedSlot = Number(item?.plinth_config?.slot);
      if (
        Number.isInteger(requestedSlot) &&
        requestedSlot >= 1 &&
        requestedSlot <= TOTAL_SLOTS &&
        !arranged[requestedSlot - 1]
      ) {
        arranged[requestedSlot - 1] = item;
      } else {
        unslotted.push(item);
      }
    });

    let cursor = 0;
    for (let i = 0; i < TOTAL_SLOTS && cursor < unslotted.length; i++) {
      if (!arranged[i]) {
        arranged[i] = unslotted[cursor++];
      }
    }

    return arranged;
  }, [filteredAccessories]);

  const tierZClasses = ['z-10', 'z-20', 'z-30'];

  const columns = useMemo(() => {
    return COLUMN_LAYOUTS.map((col) => {
      const blocks = Array.from({ length: VISIBLE_ROWS }, (_, rowIdx) => {
        const slotIndex = rowIdx * TOTAL_COLUMNS + col.colIndex;
        return {
          slotNumber: slotIndex + 1,
          product: slots[slotIndex] || null,
          wallHeightClass: col.wallHeights[rowIdx] || 'h-48',
          tierZClass: tierZClasses[rowIdx] || 'z-10',
          isFirstRow: rowIdx === 0,
          isBottomRow: rowIdx === VISIBLE_ROWS - 1,
          rowIdx,
        };
      });
      return { ...col, blocks };
    });
  }, [slots]);

  const modalSizes = Array.isArray(selectedProduct?.size_stocks)
    ? selectedProduct.size_stocks.filter((s) => s && String(s.size || '').trim())
    : [];
  const modalColors = Array.isArray(selectedProduct?.color_stocks)
    ? selectedProduct.color_stocks.filter((c) => c && String(c.name || '').trim())
    : [];
  const hasModalVariants = modalSizes.length > 0 || modalColors.length > 0;

  const activeModalColorObj =
    modalColors.find((c) => c.name === modalColor) || null;
  const activeModalSizeObj =
    modalSizes.find((s) => s.size === modalSize) || null;

  const modalAvailableStock = (() => {
    if (!selectedProduct) return 0;
    const base = Number(selectedProduct.stock || 0);
    if (base <= 0) return 0;
    if (modalSizes.length > 0 && modalColors.length > 0) {
      return Math.min(
        base,
        Number(activeModalSizeObj?.stock ?? 0),
        Number(activeModalColorObj?.stock ?? 0)
      );
    }
    if (modalSizes.length > 0) {
      return Math.min(base, Number(activeModalSizeObj?.stock ?? 0));
    }
    if (modalColors.length > 0) {
      return Math.min(base, Number(activeModalColorObj?.stock ?? 0));
    }
    return base;
  })();

  const handleModalAddToCart = () => {
    if (!selectedProduct || modalAvailableStock <= 0) return;

    if (!hasModalVariants) {
      onAddToCart(selectedProduct);
      setSelectedProduct(null);
      return;
    }

    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const existingIndex = cart.findIndex(
      (item) =>
        item.id === selectedProduct.id &&
        (item.selected_size || '') === (modalSize || '') &&
        (item.selected_color || '') === (modalColor || '')
    );

    const variantLabel = [modalSize, modalColor].filter(Boolean).join(' • ');

    if (existingIndex > -1) {
      cart[existingIndex].quantity = Math.min(
        modalAvailableStock,
        Number(cart[existingIndex].quantity || 0) + 1
      );
      cart[existingIndex].stock = modalAvailableStock;
    } else {
      cart.push({
        id: selectedProduct.id,
        name: selectedProduct.name,
        price: selectedProduct.price,
        image_url: selectedProduct.image_url,
        stock: modalAvailableStock,
        quantity: 1,
        selected_size: modalSize || null,
        selected_color: modalColor || null,
        selected_color_hex: activeModalColorObj?.hex || null,
        variant_label: variantLabel || null,
      });
    }

    localStorage.setItem('cart', JSON.stringify(cart));
    localStorage.setItem('tokokita_cart', JSON.stringify(cart));
    window.dispatchEvent(new Event('cart-updated'));
    alert(
      variantLabel
        ? `"${selectedProduct.name}" (${variantLabel}) ditambahkan ke keranjang!`
        : `"${selectedProduct.name}" ditambahkan ke keranjang!`
    );
    setSelectedProduct(null);
  };

  const cacheProductForInstantOpen = (item) => {
    try {
      sessionStorage.setItem('prefetched_product', JSON.stringify(item));
    } catch {}
  };

  return (
    <section className="relative w-full pt-8 pb-16 sm:pb-20 bg-transparent">
      {/* HEADER EDITORIAL HITAM TEBAL + FILTER MANDIRI */}
      <div className="relative z-40 max-w-7xl mx-auto px-6 sm:px-[10%] mb-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="select-none">
            <h2 className="text-4xl sm:text-6xl lg:text-[64px] font-black tracking-[-0.035em] uppercase text-neutral-950 leading-[0.9]">
              MARVEL
              <br />
              ACCESSORIES
            </h2>
            <p className="mt-3.5 text-[11px] sm:text-xs font-mono uppercase tracking-[0.22em] text-neutral-700">
              CURATED ARTIFACTS &amp; COLLECTIBLES SHOWCASE.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 pb-1">
            {['Semua', 'Aksesoris', 'Koleksi', 'Terpopuler', 'Termurah'].map(
              (tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSelectedFilter(tab)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                    selectedFilter === tab
                      ? 'bg-neutral-950 text-white shadow-sm'
                      : 'bg-white/80 hover:bg-white text-neutral-800 backdrop-blur-md border border-stone-300/70 shadow-2xs'
                  }`}
                >
                  {tab}
                </button>
              )
            )}
          </div>
        </div>
      </div>

      {/* INSTALASI 3D STEPPED ARCHITECTURAL PLINTHS (18 BALOK MENANJAK DENGAN ALAS BAWAH RATA LURUS) */}
      <div
        ref={gridRef}
        className="relative z-20 max-w-7xl mx-auto px-6 sm:px-[10%] pt-24 sm:pt-28"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-y-24 lg:gap-y-0 lg:-space-x-[16px] items-start">
          {columns.map((col) => (
            <div
              key={col.colIndex}
              className={`relative flex flex-col ${col.topShiftClass}`}
            >
              {col.blocks.map(
                ({
                  slotNumber,
                  product,
                  wallHeightClass,
                  tierZClass,
                  isFirstRow,
                  isBottomRow,
                  rowIdx,
                }) => {
                  const dropDelayMs = isDropped
                    ? rowIdx * 160 + col.colIndex * 95
                    : 0;

                  return (
                    <div
                      key={slotNumber}
                      style={{
                        transform: isDropped
                          ? 'translate3d(0, 0px, 0)'
                          : 'translate3d(0, -145px, 0)',
                        opacity: isDropped ? 1 : 0,
                        transitionProperty: isDropped
                          ? 'transform, opacity'
                          : 'none',
                        transitionDuration: isDropped ? '1150ms' : '0ms',
                        transitionTimingFunction:
                          'cubic-bezier(0.22, 1.06, 0.36, 1)',
                        transitionDelay: `${dropDelayMs}ms`,
                      }}
                      className={`${
                        isFirstRow ? '' : 'mt-20 sm:mt-24 lg:-mt-4'
                      } will-change-transform`}
                    >
                      <ObliquePlinthCube
                        product={product}
                        wallHeightClass={wallHeightClass}
                        tierZClass={tierZClass}
                        isBottomRow={isBottomRow}
                        triangleStyle={col.triangleStyle}
                        isWishlisted={
                          product ? wishlist.includes(product.id) : false
                        }
                        onToggleWishlist={onToggleWishlist}
                        onAddToCart={onAddToCart}
                        onSelectProduct={setSelectedProduct}
                      />
                    </div>
                  );
                }
              )}
            </div>
          ))}
        </div>

        {/* Bayangan Tumpuan Dasar Monumen Balok di Atas Lantai Galeri */}
        <div
          aria-hidden="true"
          style={{
            opacity: isDropped ? 1 : 0,
            transition: 'opacity 900ms ease-out 450ms',
            background:
              'radial-gradient(ellipse 52% 100% at 50% 50%, rgba(22, 20, 17, 0.22) 0%, rgba(22, 20, 17, 0.08) 58%, transparent 85%)',
          }}
          className="pointer-events-none hidden lg:block mx-auto -mt-2 h-5 w-[96%] blur-[7px]"
        />
      </div>

      {/* MODAL DETAIL PRODUK SAAT BALOK DIKLIK (Scrollable & Header/Footer Sticky agar Video tidak memotong tombol) */}
      {selectedProduct &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setSelectedProduct(null)}
            className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-[#FAF9F6] text-neutral-950 rounded-2xl border border-stone-200 shadow-2xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden"
            >
              {/* Header Modal Tetap di Atas */}
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-stone-200 shrink-0 bg-[#FAF9F6]">
                <span className="text-[11px] font-mono uppercase tracking-widest text-stone-500">
                  {selectedProduct.category}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="p-1.5 rounded-lg hover:bg-stone-200/70 text-stone-600 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Area Konten Tengah Bisa Di-Scroll */}
              <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
                {/* Panggung Balok 3D Tiga Sisi di Dalam Modal */}
                <div
                  className="relative rounded-xl overflow-hidden pt-8 px-8 flex flex-col items-center"
                  style={{
                    background:
                      'linear-gradient(180deg, #ECEAE4 0%, #E2DFD7 100%)',
                  }}
                >
                  <img
                    src={selectedProduct.image_url}
                    alt={selectedProduct.name}
                    className="w-40 h-40 object-contain drop-shadow-[0_14px_18px_rgba(0,0,0,0.18)] z-20"
                  />
                  {/* Contact Shadow */}
                  <div
                    className="w-32 h-3 -mt-2 mb-1 rounded-full blur-[2px] z-10"
                    style={{
                      background:
                        'radial-gradient(ellipse at center, rgba(12,11,10,0.45) 0%, transparent 75%)',
                    }}
                  />
                  {/* Mini 3-Face Oblique Pedestal */}
                  <div className="relative w-full max-w-xs pt-[22px] pr-[28px]">
                    <div
                      className="absolute top-0 left-0 right-0 h-[22px]"
                      style={{
                        clipPath:
                          'polygon(28px 0, 100% 0, calc(100% - 28px) 100%, 0 100%)',
                        background: '#FFFFFF',
                      }}
                    />
                    <div
                      className="absolute top-0 right-0 bottom-0 w-[28px]"
                      style={{
                        clipPath: 'polygon(0 22px, 100% 0, 100% 100%, 0 100%)',
                        background: '#DFDDD6',
                      }}
                    />
                    <div className="h-7 w-full bg-[#F5F4F0]" />
                  </div>
                </div>

                {/* Judul, Harga, Deskripsi & Stok */}
                <div className="space-y-1.5">
                  <h3 className="text-lg sm:text-xl font-extrabold text-neutral-950">
                    {selectedProduct.name}
                  </h3>
                  <p className="text-lg font-bold text-[#C83E37]">
                    Rp {Number(selectedProduct.price).toLocaleString('id-ID')}
                  </p>
                  <p className="text-xs text-stone-600 leading-relaxed pt-1">
                    {selectedProduct.description}
                  </p>
                  <p className="text-xs font-semibold text-stone-700 pt-1">
                    Stok tersedia:{' '}
                    <span className="text-neutral-950">
                      {modalAvailableStock} unit
                    </span>
                  </p>
                </div>

                {/* Pilihan Varian Warna & Ukuran (jika produk memiliki varian) */}
                {hasModalVariants && (
                  <div className="bg-white border border-stone-200/90 rounded-xl p-3.5 space-y-3">
                    {modalColors.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-800">
                          <Palette className="w-3.5 h-3.5" /> Pilih Warna
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {modalColors.map((clr, idx) => {
                            const out = Number(clr.stock || 0) <= 0;
                            const active = modalColor === clr.name;
                            return (
                              <button
                                key={`${clr.name}-${idx}`}
                                type="button"
                                onClick={() => setModalColor(clr.name)}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition ${
                                  active
                                    ? 'bg-neutral-950 text-white border-neutral-950'
                                    : out
                                    ? 'bg-stone-100 text-stone-400 border-stone-200 line-through'
                                    : 'bg-stone-50 hover:bg-stone-100 text-neutral-800 border-stone-300'
                                }`}
                              >
                                <span
                                  className="w-3 h-3 rounded-full border border-stone-400"
                                  style={{ backgroundColor: clr.hex || '#171717' }}
                                />
                                <span>{clr.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {modalSizes.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-800">
                          <Ruler className="w-3.5 h-3.5" /> Pilih Ukuran
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {modalSizes.map((sz, idx) => {
                            const out = Number(sz.stock || 0) <= 0;
                            const active = modalSize === sz.size;
                            return (
                              <button
                                key={`${sz.size}-${idx}`}
                                type="button"
                                onClick={() => setModalSize(sz.size)}
                                className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                                  active
                                    ? 'bg-neutral-950 text-white border-neutral-950'
                                    : out
                                    ? 'bg-stone-100 text-stone-400 border-stone-200 line-through'
                                    : 'bg-stone-50 hover:bg-stone-100 text-neutral-800 border-stone-300'
                                }`}
                              >
                                {sz.size}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Video Preview Produk */}
                {selectedProduct.video_url && (
                  <div className="rounded-xl overflow-hidden border border-stone-200 bg-black">
                    <div className="px-3 py-1.5 bg-neutral-900 text-white text-[11px] font-semibold flex items-center gap-1.5">
                      <Play className="w-3 h-3" /> Video Preview Produk
                    </div>
                    <video
                      src={selectedProduct.video_url}
                      controls
                      playsInline
                      className="w-full max-h-52 object-contain bg-black mx-auto"
                    />
                  </div>
                )}
              </div>

              {/* Footer Aksi Tetap di Bawah (Tidak Pernah Terpotong) */}
              <div className="px-5 py-3.5 border-t border-stone-200 bg-[#FAF9F6] shrink-0 flex flex-wrap sm:flex-nowrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleWishlist(selectedProduct.id)}
                  className="px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      wishlist.includes(selectedProduct.id)
                        ? 'fill-red-500 text-red-500'
                        : 'text-neutral-700'
                    }`}
                  />
                  <span>
                    {wishlist.includes(selectedProduct.id)
                      ? 'Tersimpan'
                      : 'Wishlist'}
                  </span>
                </button>

                <Link
                  href={`/product/${selectedProduct.id}`}
                  onClick={() => cacheProductForInstantOpen(selectedProduct)}
                  className="px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-neutral-900 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                >
                  <Eye className="w-4 h-4" />
                  <span>Detail</span>
                </Link>

                <button
                  type="button"
                  disabled={modalAvailableStock <= 0}
                  onClick={handleModalAddToCart}
                  className="w-full sm:w-auto sm:flex-1 py-2.5 px-4 rounded-xl bg-neutral-950 hover:bg-neutral-800 disabled:bg-stone-300 text-white text-xs font-bold flex items-center justify-center gap-2 transition"
                >
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                  <span>
                    {modalAvailableStock > 0
                      ? 'Tambah ke Keranjang'
                      : 'Stok Habis'}
                  </span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}