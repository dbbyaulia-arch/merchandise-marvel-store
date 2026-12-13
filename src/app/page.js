'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import ClosetHangerRail from '@/components/ClosetHangerRail';
import AccessoryPlinthDisplay from '@/components/AccessoryPlinthDisplay';
import TactileFilterRoller from '@/components/TactileFilterRoller';
import VoucherStrip from '@/components/VoucherStrip';
import FavoriteHeroSelector from '@/components/FavoriteHeroSelector';
import { Search, Heart } from 'lucide-react';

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

const isHeroMatch = (product, hero) => {
  if (!hero || !Array.isArray(hero.keywords)) return false;
  const text = `${product?.name || ''} ${product?.category || ''} ${
    product?.description || ''
  }`.toLowerCase();
  return hero.keywords.some((kw) => text.includes(kw));
};

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [sortBy, setSortBy] = useState('Terpopuler');
  const [favoriteHero, setFavoriteHero] = useState(null);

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

  const matchedHeroCount = useMemo(() => {
    if (!favoriteHero) return 0;
    return products.filter((p) => isHeroMatch(p, favoriteHero)).length;
  }, [products, favoriteHero]);

  const apparelProducts = useMemo(() => {
    let list = products.filter((p) => isApparelProduct(p));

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

    // Prioritaskan pakaian sesuai hero favorit di urutan awal rak
    if (favoriteHero) {
      const matched = list.filter((p) => isHeroMatch(p, favoriteHero));
      const unmatched = list.filter((p) => !isHeroMatch(p, favoriteHero));
      list = [...matched, ...unmatched];
    }

    return list;
  }, [products, searchQuery, selectedCategory, sortBy, favoriteHero]);

  const accessoryProducts = useMemo(() => {
    let list = products.filter((p) => !isApparelProduct(p));

    const cleanQuery = searchQuery.trim().toLowerCase();
    if (cleanQuery && !cleanQuery.includes('@')) {
      list = list.filter(
        (p) =>
          p.name?.toLowerCase().includes(cleanQuery) ||
          p.description?.toLowerCase().includes(cleanQuery) ||
          p.category?.toLowerCase().includes(cleanQuery)
      );
    }

    // Prioritaskan aksesoris sesuai hero favorit di urutan awal display
    if (favoriteHero) {
      const matched = list.filter((p) => isHeroMatch(p, favoriteHero));
      const unmatched = list.filter((p) => !isHeroMatch(p, favoriteHero));
      list = [...matched, ...unmatched];
    }

    return list;
  }, [products, searchQuery, favoriteHero]);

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

        {/* Bilah Personalisasi Hero Favorit */}
        <FavoriteHeroSelector
          onHeroChange={setFavoriteHero}
          matchedCount={matchedHeroCount}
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
        <AccessoryPlinthDisplay
          accessories={accessoryProducts}
          wishlist={wishlist}
          onToggleWishlist={handleToggleWishlist}
          onAddToCart={handleAddToCart}
        />
      )}
    </div>
  );
}