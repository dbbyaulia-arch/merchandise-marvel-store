'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import ClosetHangerRail from '@/components/ClosetHangerRail';
import AccessoryPlinthDisplay from '@/components/AccessoryPlinthDisplay';
import TactileFilterRoller from '@/components/TactileFilterRoller';
import VoucherStrip from '@/components/VoucherStrip';
import FavoriteHeroSelector, { MARVEL_HEROES } from '@/components/FavoriteHeroSelector';
import { Search, Heart, Sparkles, RotateCcw } from 'lucide-react';

const APPAREL_KEYWORDS = [
  'kaos',
  'kemeja',
  'jaket',
  'hoodie',
  'sweater',
  'celana',
  'outerwear',
  'dress',
  'rok',
  'apparel',
  'baju',
];

const isApparelProduct = (product) => {
  if (product?.display_zone === 'rack') return true;
  if (product?.display_zone === 'plinth') return false;

  const cat = (product?.category || '').toLowerCase();
  if (cat.includes('aksesoris') || cat.includes('koleksi')) return false;
  return APPAREL_KEYWORDS.some((kw) => cat.includes(kw));
};

const matchesHeroFilter = (product, heroId) => {
  if (!heroId) return true;

  // 1. Prioritaskan pengaturan manual dari Admin jika kolom hero_tags sudah diatur
  if (Array.isArray(product?.hero_tags)) {
    return product.hero_tags.includes(heroId);
  }

  // 2. Fallback deteksi kata kunci bila Admin belum mengatur tag manual
  const heroObj = MARVEL_HEROES.find((h) => h.id === heroId);
  if (!heroObj) return true;
  const text = `${product?.name || ''} ${product?.category || ''} ${
    product?.description || ''
  }`.toLowerCase();
  return heroObj.keywords.some((kw) => text.includes(kw));
};

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [sortBy, setSortBy] = useState('Terpopuler');
  const [selectedHeroId, setSelectedHeroId] = useState(null);

  useEffect(() => {
    supabase.from('page_views').insert([{ page: '/' }]).then(() => {});

    const init = async () => {
      setLoading(true);
      const { data: prods } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });

      setProducts(prods || []);

      const { data: authData } = await supabase.auth.getUser();
      const currentUser = authData?.user || null;
      setUser(currentUser);

      if (currentUser) {
        const { data: wl } = await supabase
          .from('wishlists')
          .select('product_id')
          .eq('user_id', currentUser.id);
        setWishlist((wl || []).map((row) => row.product_id));
      } else {
        setWishlist(JSON.parse(localStorage.getItem('wishlist') || '[]'));
      }

      setLoading(false);
    };

    init();
  }, []);

  const handleToggleWishlist = async (productId) => {
    const exists = wishlist.includes(productId);
    const updated = exists
      ? wishlist.filter((id) => id !== productId)
      : [...wishlist, productId];

    setWishlist(updated);

    if (user) {
      if (exists) {
        await supabase
          .from('wishlists')
          .delete()
          .eq('user_id', user.id)
          .eq('product_id', productId);
      } else {
        await supabase
          .from('wishlists')
          .insert([{ user_id: user.id, product_id: productId }]);
      }
    } else {
      localStorage.setItem('wishlist', JSON.stringify(updated));
    }
  };

  const handleAddToCart = (product) => {
    if (!product || product.stock <= 0) return;

    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const idx = cart.findIndex((item) => item.id === product.id);
    if (idx > -1) {
      cart[idx].quantity = Math.min(product.stock, cart[idx].quantity + 1);
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image_url: product.image_url,
        stock: product.stock,
        quantity: 1,
      });
    }

    localStorage.setItem('cart', JSON.stringify(cart));
    localStorage.setItem('tokokita_cart', JSON.stringify(cart));
    window.dispatchEvent(new Event('cart-updated'));
    alert(`"${product.name}" ditambahkan ke keranjang!`);
  };

  const activeHeroObj = useMemo(
    () => MARVEL_HEROES.find((h) => h.id === selectedHeroId) || null,
    [selectedHeroId]
  );

  const apparelProducts = useMemo(() => {
    let list = products.filter(
      (p) => isApparelProduct(p) && matchesHeroFilter(p, selectedHeroId)
    );

    const cleanQuery = searchQuery.trim().toLowerCase();
    if (cleanQuery && !cleanQuery.includes('@')) {
      list = list.filter(
        (p) =>
          p.name?.toLowerCase().includes(cleanQuery) ||
          p.description?.toLowerCase().includes(cleanQuery) ||
          p.category?.toLowerCase().includes(cleanQuery)
      );
    }

    if (selectedCategory !== 'Semua') {
      const cat = selectedCategory.toLowerCase();
      list = list.filter(
        (p) =>
          p.category?.toLowerCase().includes(cat) ||
          p.name?.toLowerCase().includes(cat)
      );
    }

    const hasShowcaseTag = (item, tag) =>
      String(item.category || '')
        .toLowerCase()
        .includes(tag.toLowerCase());

    if (sortBy === 'Termurah') {
      list.sort((a, b) => {
        const tagDiff =
          Number(hasShowcaseTag(b, 'Termurah')) -
          Number(hasShowcaseTag(a, 'Termurah'));
        return tagDiff !== 0 ? tagDiff : Number(a.price) - Number(b.price);
      });
    } else if (sortBy === 'Termahal') {
      list.sort((a, b) => {
        const tagDiff =
          Number(hasShowcaseTag(b, 'Termahal')) -
          Number(hasShowcaseTag(a, 'Termahal'));
        return tagDiff !== 0 ? tagDiff : Number(b.price) - Number(a.price);
      });
    } else if (sortBy === 'Terlaris') {
      list.sort((a, b) => {
        const tagDiff =
          Number(hasShowcaseTag(b, 'Terlaris')) -
          Number(hasShowcaseTag(a, 'Terlaris'));
        return tagDiff !== 0 ? tagDiff : Number(a.stock) - Number(b.stock);
      });
    } else if (sortBy === 'Trending') {
      list.sort((a, b) => {
        const tagDiff =
          Number(hasShowcaseTag(b, 'Trending')) -
          Number(hasShowcaseTag(a, 'Trending'));
        return tagDiff !== 0
          ? tagDiff
          : (b.video_url ? 1 : 0) - (a.video_url ? 1 : 0);
      });
    } else {
      list.sort(
        (a, b) =>
          Number(hasShowcaseTag(b, 'Terpopuler')) -
          Number(hasShowcaseTag(a, 'Terpopuler'))
      );
    }

    return list;
  }, [products, searchQuery, selectedCategory, sortBy, selectedHeroId]);

  const accessoryProducts = useMemo(() => {
    let list = products.filter(
      (p) => !isApparelProduct(p) && matchesHeroFilter(p, selectedHeroId)
    );

    const cleanQuery = searchQuery.trim().toLowerCase();
    if (cleanQuery && !cleanQuery.includes('@')) {
      list = list.filter(
        (p) =>
          p.name?.toLowerCase().includes(cleanQuery) ||
          p.description?.toLowerCase().includes(cleanQuery) ||
          p.category?.toLowerCase().includes(cleanQuery)
      );
    }

    return list;
  }, [products, searchQuery, selectedHeroId]);

  const handleResetHero = () => {
    setSelectedHeroId(null);
    localStorage.removeItem('marvel_favorite_hero');
  };

  return (
    <div className="relative flex-1 flex flex-col overflow-x-hidden bg-transparent">
      {/* === ZONA 1: VITRIN RAK GANTUNG PAKAIAN (LAYAR PERTAMA) === */}
      <div className="relative min-h-[calc(100svh-7.5rem)] flex flex-col">
        {/* Toolbar Kontrol Rak Pakaian */}
        <div className="max-w-7xl w-full mx-auto px-6 sm:px-16 lg:px-32 pt-2 sm:pt-3 pb-1 flex flex-wrap items-center justify-center md:justify-between gap-4 relative z-30">
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoComplete="off"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari pakaian & aksesoris..."
              className="w-full bg-white/75 hover:bg-white/90 focus:bg-white backdrop-blur-md border border-stone-300/70 rounded-full pl-9 pr-4 py-2 text-xs font-medium text-neutral-950 placeholder:text-neutral-500 focus:outline-none focus:border-neutral-950 transition shadow-2xs"
            />
          </div>

          <TactileFilterRoller
            selectedCategory={selectedCategory}
            sortBy={sortBy}
            onFilterChange={({ category, sort }) => {
              setSelectedCategory(category);
              setSortBy(sort);
            }}
          />

          <Link
            href="/wishlist"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold tracking-wide bg-white/75 hover:bg-white text-neutral-900 backdrop-blur-md transition border border-stone-300/70 shadow-2xs"
          >
            <Heart
              className={`w-3.5 h-3.5 ${
                wishlist.length > 0 ? 'fill-red-500 text-red-500' : 'text-neutral-700'
              }`}
            />
            <span>Wishlist • {wishlist.length}</span>
          </Link>
        </div>

        {/* Bilah Filter Hero Favorit */}
        <FavoriteHeroSelector
          onHeroChange={setSelectedHeroId}
          apparelCount={apparelProducts.length}
          accessoryCount={accessoryProducts.length}
        />

        {loading ? (
          <div className="flex-1 flex items-center justify-center text-xs font-semibold tracking-widest uppercase text-neutral-600">
            Menyiapkan Rak Showroom...
          </div>
        ) : (
          <>
            <ClosetHangerRail
              products={apparelProducts}
              wishlist={wishlist}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={handleAddToCart}
            />
            <VoucherStrip />
          </>
        )}
      </div>

      {/* === ZONA 2: DISPLAY BALOK PUTIH BERTINGKAT UNTUK AKSESORIS MARVEL === */}
      {!loading && (
        <div className="w-full">
          {activeHeroObj && (
            <div className="max-w-7xl w-full mx-auto px-6 sm:px-16 lg:px-32 pt-6 pb-2">
              <div className="bg-white/85 backdrop-blur-md border border-stone-300/80 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
                <div className="flex items-center gap-2 text-xs">
                  <Sparkles className="w-4 h-4 text-[#9E211F]" />
                  <span className="font-extrabold text-neutral-950">
                    Aksesoris Karakter {activeHeroObj.name}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-stone-100 text-neutral-700">
                    {accessoryProducts.length} Item
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleResetHero}
                  className="inline-flex items-center gap-1 text-[11px] font-bold px-3 py-1 rounded-full bg-neutral-950 hover:bg-[#9E211F] text-white transition cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Tampilkan Semua Aksesoris
                </button>
              </div>
            </div>
          )}

          {activeHeroObj && accessoryProducts.length === 0 ? (
            <div className="max-w-7xl w-full mx-auto px-6 sm:px-16 lg:px-32 py-8">
              <div className="bg-white/90 border border-stone-200 rounded-3xl p-8 text-center space-y-3">
                <p className="text-sm font-bold text-neutral-800">
                  Belum ada aksesoris yang ditandai untuk {activeHeroObj.name}.
                </p>
                <button
                  type="button"
                  onClick={handleResetHero}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-neutral-950 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Lihat Semua Aksesoris
                </button>
              </div>
            </div>
          ) : (
            <AccessoryPlinthDisplay
              accessories={accessoryProducts}
              wishlist={wishlist}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={handleAddToCart}
            />
          )}
        </div>
      )}
    </div>
  );
}