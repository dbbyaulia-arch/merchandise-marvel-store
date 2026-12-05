'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  ShoppingCart,
  Eye,
  X,
  Heart,
} from 'lucide-react';
import RealWoodenHanger from '@/components/RealWoodenHanger';

export default function ClosetHangerRail({
  products = [],
  wishlist = [],
  onToggleWishlist,
  onAddToCart,
}) {
  const railScrollRef = useRef(null);
  const [hoveredId, setHoveredId] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(null);

  const [isDragging, setIsDragging] = useState(false);
  const [dragStartX, setDragStartX] = useState(0);
  const [scrollStartLeft, setScrollStartLeft] = useState(0);
  const [hasMoved, setHasMoved] = useState(false);

  const activeItem =
    selectedIndex !== null && products[selectedIndex] ? products[selectedIndex] : null;

  useEffect(() => {
    if (!activeItem) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedIndex(null);
      if (e.key === 'ArrowRight') {
        setSelectedIndex((prev) => (prev + 1) % products.length);
      }
      if (e.key === 'ArrowLeft') {
        setSelectedIndex((prev) => (prev - 1 + products.length) % products.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeItem, products.length]);

  const handleMouseDown = (e) => {
    if (!railScrollRef.current) return;
    setIsDragging(true);
    setHasMoved(false);
    setDragStartX(e.pageX - railScrollRef.current.offsetLeft);
    setScrollStartLeft(railScrollRef.current.scrollLeft);
  };

  const handleMouseMove = (e) => {
    if (!isDragging || !railScrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - railScrollRef.current.offsetLeft;
    const walk = (x - dragStartX) * 1.4;
    if (Math.abs(walk) > 6) setHasMoved(true);
    railScrollRef.current.scrollLeft = scrollStartLeft - walk;
  };

  const handleMouseUpOrLeave = () => {
    setIsDragging(false);
  };

  const scrollRailBy = (offset) => {
    if (!railScrollRef.current) return;
    railScrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  const cacheProductForInstantOpen = (item) => {
    try {
      sessionStorage.setItem('prefetched_product', JSON.stringify(item));
    } catch {}
  };

  return (
    <section className="relative flex-1 flex flex-col justify-center w-full overflow-hidden select-none bg-transparent">
      <style jsx>{`
        .garment-stage-3d {
          perspective: 1100px;
        }
        .garment-rotor-3d {
          transform-style: preserve-3d;
          transform-origin: 50% 8px;
          transform: rotateY(-50deg) rotateZ(0deg);
          transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .group:hover .garment-rotor-3d {
          transform: rotateY(0deg) rotateZ(0deg) scale(1.05);
        }
      `}</style>

      {/* Info Status Koleksi di Atas Rak */}
      <div className="relative z-10 max-w-7xl w-full mx-auto px-6 sm:px-16 lg:px-32 pt-2 flex items-center justify-between text-[11px] font-semibold tracking-[0.18em] text-stone-600 uppercase">
        <span>SHOWROOM ({products.length} ITEM)</span>
        <span className="hidden sm:inline text-stone-500">
          GESER RAK • HOVER PUTAR KE DEPAN • KLIK PRODUK UNTUK DETAIL
        </span>
        <span>WISHLIST ({wishlist.length})</span>
      </div>

      {/* Panggung Utama Pipa Stainless Steel + Gantungan */}
      <div className="relative z-10 max-w-7xl w-full mx-auto py-3 sm:py-4 px-4 sm:px-14 lg:px-28">
        {products.length > 5 && (
          <>
            <button
              type="button"
              onClick={() => scrollRailBy(-320)}
              aria-label="Geser rak ke kiri"
              className="hidden md:flex absolute left-16 lg:left-32 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-[#F3F0EA]/80 hover:bg-stone-900 hover:text-[#FAF8F5] text-stone-900 backdrop-blur-md shadow-md border border-white/85 items-center justify-center transition"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => scrollRailBy(320)}
              aria-label="Geser rak ke kanan"
              className="hidden md:flex absolute right-16 lg:right-32 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-[#F3F0EA]/80 hover:bg-stone-900 hover:text-[#FAF8F5] text-stone-900 backdrop-blur-md shadow-md border border-white/85 items-center justify-center transition"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Pipa Brushed Stainless Steel Fotorealistik + Bayangan Dinding */}
        <div className="relative w-full flex items-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-6 right-6 top-6 h-3 rounded-full blur-[6px]"
            style={{ background: 'rgba(42, 36, 29, 0.24)' }}
          />

          {/* Braket Dinding Kiri */}
          <div className="relative z-20 flex items-center shrink-0">
            <div
              className="w-4 h-12 rounded-[3px] flex flex-col justify-between py-2 items-center"
              style={{
                background:
                  'linear-gradient(135deg, #f5f5f4 0%, #a8a29e 42%, #57534e 85%, #d6d3d1 100%)',
                boxShadow:
                  '2px 6px 12px rgba(28, 25, 23, 0.34), inset 0 1px 0 rgba(255,255,255,0.85)',
              }}
            >
              <span
                className="w-2 h-2 rounded-full flex items-center justify-center"
                style={{
                  background: 'radial-gradient(circle at 35% 35%, #d6d3d1, #44403c)',
                  boxShadow: 'inset 0 1px 1px rgba(0,0,0,0.6)',
                }}
              >
                <span className="w-1 h-[1px] bg-stone-800 rotate-45 block" />
              </span>
              <span
                className="w-2 h-2 rounded-full flex items-center justify-center"
                style={{
                  background: 'radial-gradient(circle at 35% 35%, #d6d3d1, #44403c)',
                  boxShadow: 'inset 0 1px 1px rgba(0,0,0,0.6)',
                }}
              >
                <span className="w-1 h-[1px] bg-stone-800 -rotate-12 block" />
              </span>
            </div>
            <div
              className="w-4 h-5 -ml-0.5 rounded-r-[2px]"
              style={{
                background:
                  'linear-gradient(180deg, #fafaf9 0%, #d6d3d1 25%, #78716c 58%, #e7e5e4 82%, #44403c 100%)',
                boxShadow: '2px 5px 10px rgba(28, 25, 23, 0.3)',
              }}
            />
          </div>

          {/* Batang Pipa Silinder Brushed Nickel/Stainless */}
          <div
            className="flex-1 h-3.5 -mx-1 relative z-10"
            style={{
              background:
                'linear-gradient(180deg, #e7e5e4 0%, #ffffff 22%, #d6d3d1 44%, #78716c 64%, #a8a29e 82%, #44403c 100%)',
              boxShadow:
                '0 12px 16px -4px rgba(28, 25, 23, 0.32), inset 0 -1px 1px rgba(28, 25, 23, 0.45)',
            }}
          />

          {/* Braket Dinding Kanan */}
          <div className="relative z-20 flex items-center shrink-0">
            <div
              className="w-4 h-5 -mr-0.5 rounded-l-[2px]"
              style={{
                background:
                  'linear-gradient(180deg, #fafaf9 0%, #d6d3d1 25%, #78716c 58%, #e7e5e4 82%, #44403c 100%)',
                boxShadow: '-2px 5px 10px rgba(28, 25, 23, 0.3)',
              }}
            />
            <div
              className="w-4 h-12 rounded-[3px] flex flex-col justify-between py-2 items-center"
              style={{
                background:
                  'linear-gradient(225deg, #f5f5f4 0%, #a8a29e 42%, #57534e 85%, #d6d3d1 100%)',
                boxShadow:
                  '-2px 6px 12px rgba(28, 25, 23, 0.34), inset 0 1px 0 rgba(255,255,255,0.85)',
              }}
            >
              <span
                className="w-2 h-2 rounded-full flex items-center justify-center"
                style={{
                  background: 'radial-gradient(circle at 35% 35%, #d6d3d1, #44403c)',
                  boxShadow: 'inset 0 1px 1px rgba(0,0,0,0.6)',
                }}
              >
                <span className="w-1 h-[1px] bg-stone-800 rotate-12 block" />
              </span>
              <span
                className="w-2 h-2 rounded-full flex items-center justify-center"
                style={{
                  background: 'radial-gradient(circle at 35% 35%, #d6d3d1, #44403c)',
                  boxShadow: 'inset 0 1px 1px rgba(0,0,0,0.6)',
                }}
              >
                <span className="w-1 h-[1px] bg-stone-800 -rotate-45 block" />
              </span>
            </div>
          </div>
        </div>

        {/* Deretan Produk Menggantung Menyamping di Batang Pipa */}
        {products.length === 0 ? (
          <div className="py-12 text-center space-y-1.5">
            <p className="text-sm font-semibold text-stone-700">
              Tidak ada pakaian yang cocok dengan filter saat ini.
            </p>
            <p className="text-xs text-stone-500">
              Ubah kata kunci pencarian atau kategori pada hang-tag di atas.
            </p>
          </div>
        ) : (
          <div
            ref={railScrollRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUpOrLeave}
            onMouseLeave={handleMouseUpOrLeave}
            className={`flex items-start justify-start md:justify-center gap-0 overflow-x-auto px-10 pb-3 -mt-[34px] relative z-20 ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
            style={{ scrollbarWidth: 'none' }}
          >
            {products.map((item, idx) => {
              const isHovered = hoveredId === item.id;
              const isLiked = wishlist.includes(item.id);

              return (
                <div
                  key={item.id || idx}
                  onMouseEnter={() => setHoveredId(item.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => {
                    if (!hasMoved) setSelectedIndex(idx);
                  }}
                  className={`garment-stage-3d group relative shrink-0 w-36 sm:w-40 md:w-44 flex flex-col items-center cursor-pointer transition-all duration-500 ${
                    isHovered
                      ? 'z-30 mx-4 sm:mx-6 translate-y-1'
                      : 'z-10 -mx-3 sm:-mx-2.5'
                  }`}
                >
                  {onToggleWishlist && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleWishlist(item.id);
                      }}
                      title={isLiked ? 'Hapus dari Wishlist' : 'Simpan ke Wishlist'}
                      className={`absolute top-11 right-2 z-40 p-1.5 rounded-full bg-[#F3F0EA]/80 backdrop-blur-md shadow border border-white/85 transition ${
                        isHovered || isLiked ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
                      }`}
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${
                          isLiked ? 'fill-red-500 text-red-500' : 'text-stone-700'
                        }`}
                      />
                    </button>
                  )}

                  <div className="garment-rotor-3d w-full flex flex-col items-center">
                    <RealWoodenHanger className="w-24 sm:w-28 h-16 sm:h-18 z-10" />

                    <div className="relative z-20 -mt-6 w-full aspect-[4/5] flex items-start justify-center">
                      <img
                        src={item.image_url}
                        alt={item.name}
                        draggable={false}
                        className="w-full h-full object-contain object-top transition-all duration-500"
                        style={{
                          filter: isHovered
                            ? 'drop-shadow(0px 26px 24px rgba(28, 25, 23, 0.36))'
                            : 'drop-shadow(14px 16px 14px rgba(28, 25, 23, 0.28))',
                        }}
                      />

                      {item.stock === 0 && (
                        <span className="absolute top-10 bg-red-600/90 text-white text-[9px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow">
                          Stok Habis
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Pill Frosted Glass Nama & Harga Saat Hover */}
                  <div
                    className={`mt-1.5 px-3 py-1 rounded-2xl bg-[#F3F0EA]/78 backdrop-blur-md shadow-md border border-white/85 text-center transition-all duration-300 w-full ${
                      isHovered
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-1 pointer-events-none'
                    }`}
                  >
                    <p className="text-[11px] font-bold text-stone-900 truncate">{item.name}</p>
                    <p className="text-[11px] font-extrabold text-stone-800">
                      Rp {Number(item.price).toLocaleString('id-ID')}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MODE ZOOM FOCUS (Dirender di document.body agar tidak bertabrakan dengan Navbar) */}
      {activeItem &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setSelectedIndex(null)}
            className="fixed inset-0 z-[100] bg-[#E6E4DF]/95 backdrop-blur-md overflow-y-auto flex items-center justify-center p-4 sm:p-6"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative z-10 max-w-xl w-full flex flex-col items-center text-center my-auto"
            >
              <button
                type="button"
                onClick={() => setSelectedIndex(null)}
                className="self-end mb-2 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/85 hover:bg-stone-900 hover:text-[#FAF8F5] text-stone-900 backdrop-blur-md border border-stone-300/80 text-xs font-bold tracking-widest uppercase shadow-sm transition"
              >
                CLOSE <X className="w-3.5 h-3.5" />
              </button>

              <div className="relative w-full flex flex-col items-center justify-center my-1">
                {products.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIndex((prev) => (prev - 1 + products.length) % products.length)
                    }
                    className="absolute left-0 sm:left-4 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-white/85 hover:bg-stone-900 hover:text-[#FAF8F5] text-stone-900 backdrop-blur-md border border-stone-300/80 shadow-lg flex items-center justify-center transition"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                )}

                <div
                  aria-hidden="true"
                  className="w-64 sm:w-72 h-3 rounded-full mt-2 relative z-10"
                  style={{
                    background:
                      'linear-gradient(180deg, #e7e5e4 0%, #ffffff 25%, #d6d3d1 48%, #78716c 70%, #44403c 100%)',
                    boxShadow: '0 8px 14px -3px rgba(28, 25, 23, 0.28)',
                  }}
                />

                <div className="flex flex-col items-center w-52 sm:w-60 -mt-[14px]">
                  <RealWoodenHanger className="w-28 sm:w-32 h-20 sm:h-24 z-10" />

                  <div className="relative z-20 -mt-7 sm:-mt-8 w-full aspect-[4/5] flex items-start justify-center">
                    <img
                      src={activeItem.image_url}
                      alt={activeItem.name}
                      className="w-full h-full object-contain object-top transition-all duration-300"
                      style={{
                        filter: 'drop-shadow(16px 26px 24px rgba(28, 25, 23, 0.34))',
                      }}
                    />
                  </div>
                </div>

                {products.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setSelectedIndex((prev) => (prev + 1) % products.length)}
                    className="absolute right-0 sm:right-4 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-white/85 hover:bg-stone-900 hover:text-[#FAF8F5] text-stone-900 backdrop-blur-md border border-stone-300/80 shadow-lg flex items-center justify-center transition"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                )}
              </div>

              <div className="bg-[#F3F0EA]/85 backdrop-blur-xl rounded-3xl p-5 sm:p-6 shadow-[0_22px_50px_rgba(44,39,33,0.14)] border border-white/90 w-full max-w-md space-y-3 -mt-2">
                <div className="flex items-center justify-center gap-2 text-xs">
                  <span className="px-3 py-0.5 rounded-full bg-[#E3DFD7]/85 border border-stone-300/60 text-stone-800 font-semibold">
                    {activeItem.category}
                  </span>
                  <span
                    className={`px-3 py-0.5 rounded-full font-semibold ${
                      activeItem.stock > 0
                        ? 'bg-[#E2E8E1]/85 text-[#2D4235] border border-[#C5D1C4]/70'
                        : 'bg-[#EFE0DD]/90 text-[#7A2E26] border border-[#DEC2BC]/70'
                    }`}
                  >
                    {activeItem.stock > 0 ? `Stok: ${activeItem.stock} unit` : 'Stok Habis'}
                  </span>
                </div>

                <h3 className="text-lg sm:text-xl font-extrabold text-stone-900">
                  {activeItem.name}
                </h3>
                <p className="text-xl font-extrabold text-stone-900">
                  Rp {Number(activeItem.price).toLocaleString('id-ID')}
                </p>

                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {onToggleWishlist && (
                    <button
                      type="button"
                      onClick={() => onToggleWishlist(activeItem.id)}
                      className={`p-2.5 rounded-full border backdrop-blur-md transition ${
                        wishlist.includes(activeItem.id)
                          ? 'bg-[#EFE0DD]/90 border-[#DEC2BC] text-[#8F2D24]'
                          : 'bg-[#FAF8F4]/70 border-stone-300/70 text-stone-700 hover:bg-[#FAF8F4]'
                      }`}
                      title="Simpan ke Wishlist"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          wishlist.includes(activeItem.id) ? 'fill-red-600 text-red-600' : ''
                        }`}
                      />
                    </button>
                  )}

                  {onAddToCart && (
                    <button
                      type="button"
                      disabled={activeItem.stock <= 0}
                      onClick={() => {
                        onAddToCart(activeItem);
                        setSelectedIndex(null);
                      }}
                      className="flex-1 min-w-[140px] bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 text-[#FAF8F5] px-4 py-2.5 rounded-full text-xs font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 shadow-sm transition"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      {activeItem.stock > 0 ? '+ Keranjang' : 'Stok Habis'}
                    </button>
                  )}

                  <Link
                    href={`/product/${activeItem.id}`}
                    onClick={() => cacheProductForInstantOpen(activeItem)}
                    className="flex-1 min-w-[140px] bg-[#FAF8F4]/70 hover:bg-[#FAF8F4] text-stone-900 border border-stone-300/70 px-4 py-2.5 rounded-full text-xs font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 transition"
                  >
                    <Eye className="w-4 h-4" /> Detail &amp; Video
                  </Link>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}