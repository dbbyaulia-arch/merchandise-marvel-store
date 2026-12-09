'use client';
import { Suspense, useEffect, useLayoutEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import RealWoodenHanger from '@/components/RealWoodenHanger';
import {
  Share2,
  ShoppingCart,
  Star,
  ArrowLeft,
  Heart,
  Copy,
  Check,
  Image as ImageIcon,
  PlayCircle,
  Ruler,
  Palette,
} from 'lucide-react';

function ShowroomBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      <div
        className="absolute inset-0"
        style={{
          background: `
            radial-gradient(ellipse 64% 56% at 50% 42%, rgba(136, 133, 126, 0.38) 0%, rgba(190, 187, 180, 0.24) 56%, rgba(255, 255, 255, 0.96) 100%),
            linear-gradient(180deg, rgba(236, 234, 230, 0.2) 0%, rgba(226, 223, 217, 0.35) 22%, rgba(212, 209, 202, 0.38) 78%, rgba(255, 255, 255, 0.96) 100%)
          `,
        }}
      />

      <div
        className="absolute inset-y-0 left-0 w-4 sm:w-14 lg:w-28"
        style={{
          background:
            'linear-gradient(90deg, #8E8B84 0%, #B3B0A9 48%, #CFCCC5 84%, #6F6C65 100%)',
          boxShadow:
            '10px 0 26px rgba(35, 33, 29, 0.24), inset -2px 0 5px rgba(25, 23, 20, 0.32)',
        }}
      />
      <div
        className="absolute inset-y-0 left-4 sm:left-14 lg:left-28 w-10 sm:w-20 lg:w-32"
        style={{
          background:
            'linear-gradient(90deg, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0.62) 38%, rgba(255,255,255,0) 100%)',
        }}
      />

      <div
        className="absolute inset-y-0 right-0 w-4 sm:w-14 lg:w-28"
        style={{
          background:
            'linear-gradient(270deg, #8E8B84 0%, #B3B0A9 48%, #CFCCC5 84%, #6F6C65 100%)',
          boxShadow:
            '-10px 0 26px rgba(35, 33, 29, 0.24), inset 2px 0 5px rgba(25, 23, 20, 0.32)',
        }}
      />
      <div
        className="absolute inset-y-0 right-4 sm:right-14 lg:right-28 w-10 sm:w-20 lg:w-32"
        style={{
          background:
            'linear-gradient(270deg, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0.62) 38%, rgba(255,255,255,0) 100%)',
        }}
      />

      <div className="absolute bottom-0 inset-x-0 h-20 sm:h-24">
        <div
          className="w-full h-[calc(100%-0.75rem)] border-t border-white"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,255,255,0.98) 0%, #EAE8E2 48%, #D4D1CA 100%)',
            boxShadow: '0 -16px 32px rgba(255, 255, 255, 0.92)',
          }}
        >
          <div className="max-w-7xl mx-auto h-full grid grid-cols-5 divide-x divide-stone-400/40 px-4 sm:px-14 lg:px-28 opacity-75">
            <div />
            <div />
            <div />
            <div />
            <div />
          </div>
        </div>

        <div
          className="w-full h-3 border-t border-white/90"
          style={{
            background: 'linear-gradient(180deg, #C9C6BE 0%, #A9A69E 100%)',
            boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.14)',
          }}
        />

        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="hidden sm:block absolute inset-0 w-full h-full pointer-events-none"
        >
          <line
            x1="7.8"
            y1="0"
            x2="0"
            y2="100"
            stroke="#7A7770"
            strokeWidth="0.35"
            opacity="0.65"
          />
          <line
            x1="92.2"
            y1="0"
            x2="100"
            y2="100"
            stroke="#7A7770"
            strokeWidth="0.35"
            opacity="0.65"
          />
        </svg>
      </div>

      <svg className="absolute inset-0 w-full h-full opacity-[0.17] mix-blend-multiply">
        <filter id="detail-plaster-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.75"
            numOctaves="3"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#detail-plaster-grain)" />
      </svg>
    </div>
  );
}

function ProductDetailSkeleton() {
  return (
    <div className="relative min-h-screen py-6 px-4 sm:px-6 pb-24 overflow-x-hidden bg-[#E6E4DF]">
      <ShowroomBackdrop />
      <div className="relative z-10 max-w-3xl mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 bg-[#F3F0EA]/75 hover:bg-stone-900 hover:text-[#FAF8F5] text-stone-900 backdrop-blur-md border border-white/85 rounded-full px-4 py-2 text-xs font-bold tracking-wider uppercase shadow-2xs transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Katalog
          </Link>
        </div>

        <div className="flex flex-col items-center justify-center pt-1">
          <div
            aria-hidden="true"
            className="w-72 sm:w-80 h-3 rounded-full mt-3 relative z-10"
            style={{
              background:
                'linear-gradient(180deg, #e7e5e4 0%, #ffffff 25%, #d6d3d1 48%, #78716c 70%, #44403c 100%)',
              boxShadow: '0 8px 14px -3px rgba(28, 25, 23, 0.28)',
            }}
          />
          <div className="flex flex-col items-center w-60 sm:w-68 -mt-[14px]">
            <RealWoodenHanger className="w-24 sm:w-28 h-16 sm:h-18 z-10" />
            <div className="w-44 sm:w-52 aspect-[4/5] rounded-3xl bg-[#F3F0EA]/55 border border-white/70 animate-pulse mt-2" />
          </div>
        </div>

        <div className="max-w-xl w-full mx-auto -mt-3 bg-[#F3F0EA]/68 backdrop-blur-xl rounded-3xl p-6 sm:p-8 shadow-[0_22px_50px_rgba(44,39,33,0.14)] border border-white/80 space-y-4 animate-pulse">
          <div className="flex justify-center gap-2">
            <div className="h-6 w-20 rounded-full bg-stone-300/60" />
            <div className="h-6 w-32 rounded-full bg-stone-300/60" />
          </div>
          <div className="h-7 w-48 mx-auto rounded-xl bg-stone-300/60" />
          <div className="h-7 w-36 mx-auto rounded-xl bg-stone-300/60" />
          <div className="h-12 w-full rounded-2xl bg-stone-300/50" />
        </div>
      </div>
    </div>
  );
}

function ProductDetailContent() {
  const params = useParams();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const router = useRouter();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [qty, setQty] = useState(1);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [user, setUser] = useState(null);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mediaMode, setMediaMode] = useState('photo'); // 'photo' | 'video'

  // Baca data produk hasil klik sebelumnya secara sinkron sebelum browser menggambar layar
  useLayoutEffect(() => {
    if (!id) return;
    try {
      const raw = sessionStorage.getItem('prefetched_product');
      if (raw) {
        const cached = JSON.parse(raw);
        if (String(cached?.id) === String(id)) {
          setProduct(cached);
          setLoading(false);
        }
      }
    } catch {}
  }, [id]);

  useEffect(() => {
    if (!id) return;

    const loadDetail = async () => {
      const hasPrefetched =
        product && String(product.id) === String(id);
      if (!hasPrefetched) {
        setLoading(true);
      }

      const { data: prod } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .single();

      if (prod) {
        setProduct(prod);

        // 1. Ambil kata utama kategori (misal: "Sweater" dari "Sweater • Terlaris")
        const mainCategory = (prod.category || '').split('•')[0].trim();
        let finalRecommendations = [];

        // 2. Cari produk dengan kategori utama yang mirip terlebih dahulu
        if (mainCategory) {
          const { data: similarItems } = await supabase
            .from('products')
            .select('*')
            .neq('id', prod.id)
            .ilike('category', `%${mainCategory}%`)
            .limit(4);

          finalRecommendations = similarItems || [];
        }

        // 3. Jika jumlahnya kurang dari 4, lengkapi dengan baju/item lain dari katalog
        if (finalRecommendations.length < 4) {
          const excludedIds = new Set([
            prod.id,
            ...finalRecommendations.map((item) => item.id),
          ]);

          const { data: otherItems } = await supabase
            .from('products')
            .select('*')
            .neq('id', prod.id)
            .order('created_at', { ascending: false })
            .limit(8);

          const additionalItems = (otherItems || [])
            .filter((item) => !excludedIds.has(item.id))
            .slice(0, 4 - finalRecommendations.length);

          finalRecommendations = [...finalRecommendations, ...additionalItems];
        }

        setRelated(finalRecommendations);
      }

      const { data: rev } = await supabase
        .from('reviews')
        .select('*')
        .eq('product_id', id)
        .order('created_at', { ascending: false });

      setReviews(rev || []);

      const { data: authData } = await supabase.auth.getUser();
      const currentUser = authData?.user || null;
      setUser(currentUser);

      if (currentUser) {
        const { data: wl } = await supabase
          .from('wishlists')
          .select('id')
          .eq('user_id', currentUser.id)
          .eq('product_id', id)
          .maybeSingle();

        setIsWishlisted(!!wl);
      } else {
        const localWl = JSON.parse(localStorage.getItem('wishlist') || '[]');
        setIsWishlisted(localWl.includes(id));
      }

      setLoading(false);
    };

    loadDetail();
  }, [id]);

  const sizeOptions = Array.isArray(product?.size_stocks)
    ? product.size_stocks.filter((item) => item && String(item.size || '').trim())
    : [];
  const colorOptions = Array.isArray(product?.color_stocks)
    ? product.color_stocks.filter((item) => item && String(item.name || '').trim())
    : [];

  const hasSizeVariants = sizeOptions.length > 0;
  const hasColorVariants = colorOptions.length > 0;

  // Otomatis pilih ukuran & warna pertama yang masih tersedia saat produk dimuat
  useEffect(() => {
    if (!product) return;

    if (sizeOptions.length > 0) {
      const isCurrentValid = sizeOptions.some((s) => s.size === selectedSize);
      if (!isCurrentValid) {
        const firstAvailable = sizeOptions.find((s) => Number(s.stock || 0) > 0);
        setSelectedSize(firstAvailable ? firstAvailable.size : sizeOptions[0].size);
      }
    } else if (selectedSize) {
      setSelectedSize('');
    }

    if (colorOptions.length > 0) {
      const isCurrentColorValid = colorOptions.some((c) => c.name === selectedColor);
      if (!isCurrentColorValid) {
        const firstAvailableColor = colorOptions.find((c) => Number(c.stock || 0) > 0);
        setSelectedColor(
          firstAvailableColor ? firstAvailableColor.name : colorOptions[0].name
        );
      }
    } else if (selectedColor) {
      setSelectedColor('');
    }
  }, [product?.id, product?.size_stocks, product?.color_stocks]);

  const activeSizeObj = hasSizeVariants
    ? sizeOptions.find((s) => s.size === selectedSize) || null
    : null;
  const activeColorObj = hasColorVariants
    ? colorOptions.find((c) => c.name === selectedColor) || null
    : null;

  const computeAvailableStock = () => {
    if (!product) return 0;
    const baseStock = Number(product.stock || 0);
    if (baseStock <= 0) return 0;

    if (hasSizeVariants && hasColorVariants) {
      const sStock = Number(activeSizeObj?.stock ?? 0);
      const cStock = Number(activeColorObj?.stock ?? 0);
      return Math.min(baseStock, sStock, cStock);
    }
    if (hasSizeVariants) {
      return Math.min(baseStock, Number(activeSizeObj?.stock ?? 0));
    }
    if (hasColorVariants) {
      return Math.min(baseStock, Number(activeColorObj?.stock ?? 0));
    }
    return baseStock;
  };

  const availableStock = computeAvailableStock();

  // Pastikan jumlah pembelian (qty) tidak melebihi sisa stok varian terpilih
  useEffect(() => {
    setQty((prev) => {
      if (availableStock <= 0) return 1;
      return Math.min(Math.max(1, prev), availableStock);
    });
  }, [availableStock]);

  const handleSelectSize = (sizeItem) => {
    setSelectedSize(sizeItem.size);
    const nextMax = Number(sizeItem.stock || 0);
    if (nextMax > 0) {
      setQty((prev) => Math.min(prev, nextMax));
    }
  };

  const handleSelectColor = (colorItem) => {
    setSelectedColor(colorItem.name);
    const nextMax = Number(colorItem.stock || 0);
    if (nextMax > 0) {
      setQty((prev) => Math.min(prev, nextMax));
    }
  };

  const addToCart = () => {
    if (!product) return;

    if (hasSizeVariants && !selectedSize) {
      alert('Silakan pilih ukuran produk terlebih dahulu.');
      return;
    }
    if (hasColorVariants && !selectedColor) {
      alert('Silakan pilih warna produk terlebih dahulu.');
      return;
    }
    if (availableStock <= 0) {
      alert('Maaf, stok untuk varian yang dipilih sedang habis.');
      return;
    }

    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const existingIndex = cart.findIndex(
      (item) =>
        item.id === product.id &&
        (item.selected_size || '') === (selectedSize || '') &&
        (item.selected_color || '') === (selectedColor || '')
    );

    const variantParts = [selectedSize, selectedColor].filter(Boolean);
    const variantLabel = variantParts.join(' • ');

    if (existingIndex > -1) {
      const currentCartQty = Number(cart[existingIndex].quantity || 0);
      if (currentCartQty >= availableStock) {
        alert(
          `Jumlah di keranjang sudah mencapai batas sisa stok (${availableStock} unit).`
        );
        return;
      }
      cart[existingIndex].quantity = Math.min(
        availableStock,
        currentCartQty + qty
      );
      cart[existingIndex].stock = availableStock;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image_url: product.image_url,
        stock: availableStock,
        quantity: Math.min(qty, availableStock),
        selected_size: selectedSize || null,
        selected_color: selectedColor || null,
        selected_color_hex: activeColorObj?.hex || null,
        variant_label: variantLabel || null,
      });
    }

    localStorage.setItem('cart', JSON.stringify(cart));
    localStorage.setItem('tokokita_cart', JSON.stringify(cart));
    window.dispatchEvent(new Event('cart-updated'));
    alert(
      variantLabel
        ? `Produk (${variantLabel}) berhasil ditambahkan ke keranjang!`
        : 'Produk berhasil ditambahkan ke keranjang!'
    );
    router.push('/cart');
  };

  const toggleWishlist = async () => {
    const nextState = !isWishlisted;
    setIsWishlisted(nextState);

    if (user) {
      if (nextState) {
        await supabase
          .from('wishlists')
          .insert([{ user_id: user.id, product_id: product.id }]);
      } else {
        await supabase
          .from('wishlists')
          .delete()
          .eq('user_id', user.id)
          .eq('product_id', product.id);
      }
    } else {
      const localWl = JSON.parse(localStorage.getItem('wishlist') || '[]');
      const updated = nextState
        ? [...new Set([...localWl, product.id])]
        : localWl.filter((item) => item !== product.id);
      localStorage.setItem('wishlist', JSON.stringify(updated));
    }
  };

  const shareWhatsApp = () => {
    const text = `Cek produk ${product.name} seharga Rp ${Number(product.price).toLocaleString('id-ID')} di sini: ${window.location.href}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const copyProductLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading && !product) {
    return <ProductDetailSkeleton />;
  }

  if (!product) {
    return (
      <div className="relative min-h-screen bg-[#E6E4DF] flex flex-col items-center justify-center gap-3">
        <ShowroomBackdrop />
        <p className="relative z-10 text-stone-700 font-medium">Produk tidak ditemukan.</p>
        <Link
          href="/"
          className="relative z-10 px-4 py-2 rounded-full bg-stone-900 text-[#FAF8F5] text-xs font-bold uppercase tracking-wider"
        >
          Kembali ke Katalog
        </Link>
      </div>
    );
  }

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  const hasAnyVariants = hasSizeVariants || hasColorVariants;

  return (
    <div className="relative min-h-screen py-6 px-4 sm:px-6 pb-24 overflow-x-hidden bg-[#E6E4DF]">
      <ShowroomBackdrop />

      {/* === KONTEN DETAIL PRODUK === */}
      <div className="relative z-10 max-w-3xl mx-auto space-y-5">
        {/* Tombol Navigasi Kapsul Warm Frosted Glass */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 bg-[#F3F0EA]/75 hover:bg-stone-900 hover:text-[#FAF8F5] text-stone-900 backdrop-blur-md border border-white/85 rounded-full px-4 py-2 text-xs font-bold tracking-wider uppercase shadow-2xs transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Katalog
          </Link>

          {product.video_url && (
            <div className="inline-flex rounded-full bg-[#F3F0EA]/75 backdrop-blur-md p-1 border border-white/85 shadow-2xs">
              <button
                type="button"
                onClick={() => setMediaMode('photo')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                  mediaMode === 'photo'
                    ? 'bg-stone-900 text-[#FAF8F5] shadow-xs'
                    : 'text-stone-700 hover:text-stone-950'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" /> Foto Produk
              </button>
              <button
                type="button"
                onClick={() => setMediaMode('video')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                  mediaMode === 'video'
                    ? 'bg-stone-900 text-[#FAF8F5] shadow-xs'
                    : 'text-stone-700 hover:text-stone-950'
                }`}
              >
                <PlayCircle className="w-3.5 h-3.5" /> Video Demo
              </button>
            </div>
          )}
        </div>

        {/* Panggung Display Produk Menggantung pada Pipa Stainless */}
        <div className="flex flex-col items-center justify-center pt-1">
          {mediaMode === 'video' && product.video_url ? (
            <div className="w-full max-w-md rounded-3xl overflow-hidden shadow-2xl border border-white/80 bg-black">
              <video controls autoPlay className="w-full max-h-80 object-contain">
                <source src={product.video_url} type="video/mp4" />
                Browser Anda tidak mendukung pemutar video.
              </video>
            </div>
          ) : (
            <div className="relative w-full max-w-md flex flex-col items-center">
              <div
                aria-hidden="true"
                className="w-72 sm:w-80 h-3 rounded-full mt-3 relative z-10"
                style={{
                  background:
                    'linear-gradient(180deg, #e7e5e4 0%, #ffffff 25%, #d6d3d1 48%, #78716c 70%, #44403c 100%)',
                  boxShadow: '0 8px 14px -3px rgba(28, 25, 23, 0.28)',
                }}
              />

              <div className="flex flex-col items-center w-60 sm:w-68 -mt-[14px]">
                <RealWoodenHanger className="w-24 sm:w-28 h-16 sm:h-18 z-10" />
                <div className="relative z-20 -mt-5 sm:-mt-6 w-full aspect-[4/5] flex items-start justify-center">
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="w-full h-full object-contain object-top"
                    style={{
                      filter: 'drop-shadow(14px 24px 22px rgba(28, 25, 23, 0.30))',
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Kontainer Penjelasan & Aksi Utama (Warm Frosted Stone Glass) */}
        <div className="max-w-xl w-full mx-auto -mt-3 bg-[#F3F0EA]/68 backdrop-blur-xl rounded-3xl p-6 sm:p-8 shadow-[0_22px_50px_rgba(44,39,33,0.14)] border border-white/80 space-y-5">
          <div className="text-center space-y-2">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="text-xs bg-[#E3DFD7]/85 border border-stone-300/60 text-stone-800 px-3 py-1 rounded-full font-semibold">
                {product.category}
              </span>
              <span
                className={`text-xs px-3 py-1 rounded-full font-semibold ${
                  availableStock > 0
                    ? 'bg-[#E2E8E1]/85 text-[#2D4235] border border-[#C5D1C4]/70'
                    : 'bg-[#EFE0DD]/90 text-[#7A2E26] border border-[#DEC2BC]/70'
                }`}
              >
                {availableStock > 0
                  ? hasAnyVariants
                    ? `Sisa Stok Varian: ${availableStock} unit`
                    : `Stok: ${availableStock} unit tersedia`
                  : 'Stok Habis'}
              </span>
              {avgRating && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 bg-[#F2E9D8]/90 border border-[#E2D1B3]/80 px-3 py-1 rounded-full">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  {avgRating} ({reviews.length})
                </span>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl font-extrabold text-stone-900 pt-1">
              {product.name}
            </h1>
            <p className="text-2xl font-extrabold text-stone-900">
              Rp {Number(product.price).toLocaleString('id-ID')}
            </p>
            <p className="text-sm text-stone-700 leading-relaxed pt-1">
              {product.description || 'Deskripsi produk belum ditambahkan.'}
            </p>
          </div>

          {/* PEMILIHAN VARIAN WARNA & UKURAN BESERTA SISA STOK */}
          {hasAnyVariants && (
            <div className="bg-[#FAF8F4]/75 backdrop-blur-md border border-white/90 rounded-2xl p-4 space-y-4">
              {/* Pilihan Warna */}
              {hasColorVariants && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-extrabold uppercase tracking-wider text-stone-900">
                      <Palette className="w-3.5 h-3.5 text-stone-700" />
                      Pilih Warna
                    </span>
                    {activeColorObj && (
                      <span
                        className={`font-semibold ${
                          Number(activeColorObj.stock || 0) > 0
                            ? 'text-[#2D4235]'
                            : 'text-[#7A2E26]'
                        }`}
                      >
                        {activeColorObj.name} •{' '}
                        {Number(activeColorObj.stock || 0) > 0
                          ? `Sisa ${activeColorObj.stock} stok`
                          : 'Stok habis'}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {colorOptions.map((clr, idx) => {
                      const clrStock = Number(clr.stock || 0);
                      const isSelected = selectedColor === clr.name;
                      const isOut = clrStock <= 0;

                      return (
                        <button
                          key={`${clr.name}-${idx}`}
                          type="button"
                          onClick={() => handleSelectColor(clr)}
                          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                            isSelected
                              ? 'bg-stone-900 text-[#FAF8F5] border-stone-900 shadow-xs'
                              : isOut
                              ? 'bg-stone-200/50 text-stone-400 border-stone-300/60 line-through'
                              : 'bg-white/90 hover:bg-white text-stone-900 border-stone-300/80'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-stone-400/80 shrink-0"
                            style={{ backgroundColor: clr.hex || '#171717' }}
                          />
                          <span>{clr.name}</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                              isSelected
                                ? 'bg-white/20 text-[#FAF8F5]'
                                : isOut
                                ? 'bg-red-100/80 text-red-700 no-underline'
                                : 'bg-stone-200/80 text-stone-700'
                            }`}
                          >
                            {isOut ? 'Habis' : `Stok ${clrStock}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Pilihan Ukuran */}
              {hasSizeVariants && (
                <div
                  className={`space-y-2 ${
                    hasColorVariants ? 'pt-3 border-t border-stone-300/50' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-extrabold uppercase tracking-wider text-stone-900">
                      <Ruler className="w-3.5 h-3.5 text-stone-700" />
                      Pilih Ukuran
                    </span>
                    {activeSizeObj && (
                      <span
                        className={`font-semibold ${
                          Number(activeSizeObj.stock || 0) > 0
                            ? 'text-[#2D4235]'
                            : 'text-[#7A2E26]'
                        }`}
                      >
                        Ukuran {activeSizeObj.size} •{' '}
                        {Number(activeSizeObj.stock || 0) > 0
                          ? `Sisa ${activeSizeObj.stock} stok`
                          : 'Stok habis'}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {sizeOptions.map((sz, idx) => {
                      const szStock = Number(sz.stock || 0);
                      const isSelected = selectedSize === sz.size;
                      const isOut = szStock <= 0;

                      return (
                        <button
                          key={`${sz.size}-${idx}`}
                          type="button"
                          onClick={() => handleSelectSize(sz)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                            isSelected
                              ? 'bg-stone-900 text-[#FAF8F5] border-stone-900 shadow-xs'
                              : isOut
                              ? 'bg-stone-200/50 text-stone-400 border-stone-300/60 line-through'
                              : 'bg-white/90 hover:bg-white text-stone-900 border-stone-300/80'
                          }`}
                        >
                          <span>{sz.size}</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                              isSelected
                                ? 'bg-white/20 text-[#FAF8F5]'
                                : isOut
                                ? 'bg-red-100/80 text-red-700 no-underline'
                                : 'bg-stone-200/80 text-stone-700'
                            }`}
                          >
                            {isOut ? 'Habis' : `Stok ${szStock}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Baris Kontrol Pembelian */}
          <div className="space-y-1.5 pt-1">
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
              <div className="inline-flex items-center rounded-full border border-stone-300/70 bg-[#FAF8F4]/70 backdrop-blur-md p-1">
                <button
                  type="button"
                  disabled={availableStock <= 0}
                  onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                  className="w-8 h-8 rounded-full hover:bg-white disabled:opacity-40 font-bold text-stone-900 transition"
                >
                  -
                </button>
                <span className="w-8 text-center text-sm font-bold text-stone-900">{qty}</span>
                <button
                  type="button"
                  disabled={availableStock <= 0 || qty >= availableStock}
                  onClick={() =>
                    setQty((prev) => Math.min(Math.max(1, availableStock), prev + 1))
                  }
                  className="w-8 h-8 rounded-full hover:bg-white disabled:opacity-40 font-bold text-stone-900 transition"
                >
                  +
                </button>
              </div>

              <button
                onClick={toggleWishlist}
                className={`sm:order-3 p-3 rounded-full border backdrop-blur-md transition ml-auto sm:ml-0 ${
                  isWishlisted
                    ? 'bg-[#EFE0DD]/90 border-[#DEC2BC] text-[#8F2D24]'
                    : 'bg-[#FAF8F4]/70 border-stone-300/70 text-stone-700 hover:bg-[#FAF8F4]'
                }`}
                title="Simpan ke Wishlist"
              >
                <Heart
                  className={`w-4 h-4 ${
                    isWishlisted ? 'fill-red-600 text-red-600' : ''
                  }`}
                />
              </button>

              <button
                disabled={availableStock <= 0}
                onClick={addToCart}
                className="w-full sm:w-auto sm:flex-1 sm:order-2 bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 text-[#FAF8F5] rounded-full py-3 px-4 sm:px-6 font-bold text-xs tracking-wider uppercase flex items-center justify-center gap-2 shadow-sm transition"
              >
                <ShoppingCart className="w-4 h-4 shrink-0" />
                <span>{availableStock > 0 ? '+ Tambah ke Keranjang' : 'Stok Habis'}</span>
              </button>
            </div>

            {availableStock > 0 && availableStock <= 5 && (
              <p className="text-[11px] text-amber-800 font-semibold text-center">
                Stok terbatas: tersisa {availableStock} unit untuk pilihan ini.
              </p>
            )}
          </div>

          {/* Baris Bagikan Produk */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 pt-3 border-t border-stone-300/60">
            <button
              onClick={shareWhatsApp}
              className="flex-1 min-w-[160px] bg-[#E2ECE5]/85 hover:bg-[#D5E4DA] text-[#1F422E] border border-[#BFD3C6]/80 py-2.5 px-4 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" /> Bagikan ke WhatsApp
            </button>
            <button
              onClick={copyProductLink}
              className="w-full sm:w-auto bg-[#FAF8F4]/70 hover:bg-[#FAF8F4] text-stone-900 border border-stone-300/70 py-2.5 px-4 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#2D4235] shrink-0" />
              ) : (
                <Copy className="w-3.5 h-3.5 shrink-0" />
              )}
              {copied ? 'Link Tersalin' : 'Salin Link'}
            </button>
          </div>
        </div>

        {/* Kartu Ulasan & Rating Pembeli (Warm Frosted Stone Glass) */}
        <div className="max-w-xl w-full mx-auto bg-[#F3F0EA]/68 backdrop-blur-xl rounded-3xl p-6 shadow-[0_16px_40px_rgba(44,39,33,0.10)] border border-white/80 space-y-4">
          <h2 className="text-base font-extrabold text-stone-900">
            Ulasan & Rating Pembeli ({reviews.length})
          </h2>

          {reviews.length === 0 ? (
            <p className="text-xs text-stone-600">
              Belum ada ulasan untuk produk ini. Ulasan dapat diberikan setelah pesanan selesai.
            </p>
          ) : (
            <div className="space-y-3 divide-y divide-stone-300/50">
              {reviews.map((rev) => (
                <div key={rev.id} className="pt-3 first:pt-0">
                  <div className="flex items-center gap-1 text-amber-600 text-sm">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    ))}
                    <span className="text-stone-900 font-bold text-xs ml-2">
                      {rev.user_name || 'Pembeli'}
                    </span>
                  </div>
                  <p className="text-xs text-stone-700 mt-1 leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Rekomendasi Produk Serupa & Koleksi Lainnya (Warm Frosted Stone Glass) */}
        {related.length > 0 && (
          <div className="max-w-xl w-full mx-auto pt-1 space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-stone-800">
              Rekomendasi Serupa &amp; Koleksi Lainnya
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {related.map((item) => (
                <Link
                  key={item.id}
                  href={`/product/${item.id}`}
                  onClick={() => {
                    try {
                      sessionStorage.setItem('prefetched_product', JSON.stringify(item));
                    } catch {}
                  }}
                  className="bg-[#F3F0EA]/68 hover:bg-[#F3F0EA]/90 backdrop-blur-xl rounded-2xl p-3 border border-white/80 shadow-sm hover:shadow-md transition flex items-center gap-3"
                >
                  <div className="w-14 h-16 rounded-xl bg-[#E6E4DF]/80 p-1.5 flex items-center justify-center shrink-0">
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-xs text-stone-900 truncate">{item.name}</h3>
                    <p className="text-stone-800 font-extrabold text-xs mt-0.5">
                      Rp {Number(item.price).toLocaleString('id-ID')}
                    </p>
                    <p className="text-[11px] text-stone-600">Stok: {item.stock}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProductDetailPage() {
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <ProductDetailContent />
    </Suspense>
  );
}