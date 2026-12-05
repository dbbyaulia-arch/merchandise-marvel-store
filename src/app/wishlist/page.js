'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import ClosetHangerRail from '@/components/ClosetHangerRail';
import { ArrowLeft, Heart } from 'lucide-react';

export default function WishlistPage() {
  const router = useRouter();
  const [products, setProducts] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadWishlistProducts = async () => {
      setLoading(true);

      const { data: authData } = await supabase.auth.getUser();
      const currentUser = authData?.user || null;
      setUser(currentUser);

      let ids = [];

      if (currentUser) {
        const { data: wlRows } = await supabase
          .from('wishlists')
          .select('product_id')
          .eq('user_id', currentUser.id);

        ids = (wlRows || []).map((row) => row.product_id);
      } else {
        ids = JSON.parse(localStorage.getItem('wishlist') || '[]');
      }

      setWishlistIds(ids);

      if (ids.length > 0) {
        const { data: prodData } = await supabase
          .from('products')
          .select('*')
          .in('id', ids);

        setProducts(prodData || []);
      } else {
        setProducts([]);
      }

      setLoading(false);
    };

    loadWishlistProducts();
  }, []);

  const handleToggleWishlist = async (productId) => {
    const nextIds = wishlistIds.filter((id) => id !== productId);
    setWishlistIds(nextIds);
    setProducts((prev) => prev.filter((item) => item.id !== productId));

    if (user) {
      await supabase
        .from('wishlists')
        .delete()
        .eq('user_id', user.id)
        .eq('product_id', productId);
    } else {
      localStorage.setItem('wishlist', JSON.stringify(nextIds));
    }
  };

  const handleAddToCart = (item) => {
    if (!item || item.stock <= 0) return;

    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const existingIndex = cart.findIndex((c) => c.id === item.id);

    if (existingIndex > -1) {
      cart[existingIndex].quantity = Math.min(
        item.stock,
        cart[existingIndex].quantity + 1
      );
    } else {
      cart.push({
        id: item.id,
        name: item.name,
        price: item.price,
        image_url: item.image_url,
        stock: item.stock,
        quantity: 1,
      });
    }

    localStorage.setItem('cart', JSON.stringify(cart));
    localStorage.setItem('tokokita_cart', JSON.stringify(cart));
    window.dispatchEvent(new Event('cart-updated'));
    alert(`"${item.name}" ditambahkan ke keranjang!`);
    router.push('/cart');
  };

  return (
    <div className="relative min-h-[calc(100vh-5rem)] flex flex-col justify-between overflow-x-hidden bg-[#E6E4DF]">
      {/* === 3D ARCHITECTURAL SHOWROOM DISPLAY ALCOVE (SAMA DENGAN LANDING PAGE) === */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
      >
        <div
          className="absolute inset-0"
          style={{
            background: `
              radial-gradient(ellipse 64% 56% at 50% 45%, rgba(136, 133, 126, 0.38) 0%, rgba(190, 187, 180, 0.24) 56%, rgba(255, 255, 255, 0.96) 100%),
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
          <filter id="wishlist-plaster-grain">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.75"
              numOctaves="3"
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#wishlist-plaster-grain)" />
        </svg>
      </div>

      {/* === HEADER KAPSUL WISHLIST === */}
      <div className="relative z-10 max-w-7xl w-full mx-auto px-6 sm:px-16 lg:px-32 pt-5 sm:pt-6 pb-2 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 bg-white/75 hover:bg-neutral-950 hover:text-white text-neutral-900 backdrop-blur-md border border-white/80 rounded-full px-4 py-2 text-xs font-bold tracking-wider uppercase shadow-2xs transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Katalog
        </Link>

        <div className="inline-flex items-center gap-2 bg-white/75 backdrop-blur-md border border-white/80 rounded-full px-4 py-2 text-xs font-extrabold text-neutral-900 shadow-2xs">
          <Heart className="w-3.5 h-3.5 fill-red-500 text-red-500" />
          <span>Koleksi Wishlist Saya ({products.length})</span>
        </div>
      </div>

      {/* === RAK GANTUNGAN 3D PRODUK WISHLIST === */}
      {loading ? (
        <div className="relative z-10 flex-1 flex items-center justify-center py-24 text-xs font-semibold tracking-widest uppercase text-neutral-600">
          Menyiapkan Rak Wishlist...
        </div>
      ) : products.length === 0 ? (
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-4 py-20 space-y-4">
          <div className="w-14 h-14 rounded-full bg-white/80 border border-white flex items-center justify-center shadow-sm">
            <Heart className="w-6 h-6 text-stone-400" />
          </div>
          <div className="space-y-1">
            <h1 className="text-base font-extrabold text-stone-900">
              Wishlist Anda Masih Kosong
            </h1>
            <p className="text-xs text-stone-600 max-w-xs">
              Klik ikon hati pada produk di showroom utama untuk menyimpannya ke rak ini.
            </p>
          </div>
          <Link
            href="/"
            className="px-5 py-2.5 rounded-full bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider transition shadow-sm"
          >
            Jelajahi Showroom
          </Link>
        </div>
      ) : (
        <ClosetHangerRail
          products={products}
          wishlist={wishlistIds}
          onToggleWishlist={handleToggleWishlist}
          onAddToCart={handleAddToCart}
        />
      )}
    </div>
  );
}