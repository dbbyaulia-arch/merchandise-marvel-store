'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { MARVEL_HEROES } from '@/components/FavoriteHeroSelector';
import { Sparkles, Check, Search, Wand2, Shirt, Gem } from 'lucide-react';

const isApparelCheck = (product) => {
  if (product?.display_zone === 'rack') return true;
  if (product?.display_zone === 'plinth') return false;
  const cat = (product?.category || '').toLowerCase();
  if (cat.includes('aksesoris') || cat.includes('koleksi')) return false;
  return ['kaos', 'kemeja', 'jaket', 'hoodie', 'sweater', 'celana', 'outerwear', 'apparel', 'baju'].some(
    (kw) => cat.includes(kw)
  );
};

export default function HeroFilterManagerTab({ onReload }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [autoTagging, setAutoTagging] = useState(false);
  const [zoneFilter, setZoneFilter] = useState('all');
  const [search, setSearch] = useState('');

  const loadProducts = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('products')
      .select('id, name, category, description, image_url, display_zone, hero_tags')
      .order('created_at', { ascending: false });
    setProducts(data || []);
    setLoading(false);
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleToggleHeroTag = async (product, heroId) => {
    const currentTags = Array.isArray(product.hero_tags) ? product.hero_tags : [];
    const nextTags = currentTags.includes(heroId)
      ? currentTags.filter((id) => id !== heroId)
      : [...currentTags, heroId];

    setSavingId(product.id);
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, hero_tags: nextTags } : p))
    );

    const { error } = await supabase
      .from('products')
      .update({ hero_tags: nextTags })
      .eq('id', product.id);

    setSavingId('');
    if (error) {
      alert('Gagal menyimpan tag hero: ' + error.message);
      loadProducts();
    } else if (onReload) {
      onReload();
    }
  };

  const handleAutoDetectAll = async () => {
    if (
      !confirm(
        'Isi otomatis tag hero pada produk yang belum memiliki tag manual berdasarkan nama & deskripsinya?'
      )
    ) {
      return;
    }

    setAutoTagging(true);
    for (const prod of products) {
      if (Array.isArray(prod.hero_tags) && prod.hero_tags.length > 0) continue;

      const text = `${prod.name || ''} ${prod.category || ''} ${prod.description || ''}`.toLowerCase();
      const detected = MARVEL_HEROES.filter((h) =>
        h.keywords.some((kw) => text.includes(kw))
      ).map((h) => h.id);

      await supabase
        .from('products')
        .update({ hero_tags: detected })
        .eq('id', prod.id);
    }
    await loadProducts();
    setAutoTagging(false);
    if (onReload) onReload();
    alert('Deteksi otomatis selesai! Anda tetap bisa klik pil hero di bawah untuk mengubahnya secara manual.');
  };

  const filteredProducts = products.filter((p) => {
    const isRack = isApparelCheck(p);
    const tags = Array.isArray(p.hero_tags) ? p.hero_tags : [];

    if (zoneFilter === 'rack' && !isRack) return false;
    if (zoneFilter === 'plinth' && isRack) return false;
    if (zoneFilter === 'unassigned' && tags.length > 0) return false;

    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        p.name?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="bg-[#FAF9F6] border border-stone-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#9E211F]" />
              <h2 className="text-sm font-extrabold text-neutral-950">
                Pengaturan Manual Filter Hero (Spider-Man, Thor, dll.)
              </h2>
            </div>
            <p className="text-xs text-stone-500 mt-1">
              Klik nama karakter pada masing-masing produk (Pakaian maupun Aksesoris) untuk menentukan hasil filter pembeli di halaman utama.
            </p>
          </div>

          <button
            type="button"
            disabled={autoTagging}
            onClick={handleAutoDetectAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-neutral-950 hover:bg-[#9E211F] text-white text-xs font-bold transition cursor-pointer"
          >
            <Wand2 className="w-3.5 h-3.5" />
            {autoTagging ? 'Mendeteksi...' : 'Auto-Isi dari Nama Produk'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: `Semua Produk (${products.length})` },
              {
                id: 'rack',
                label: `Rak Pakaian (${products.filter((p) => isApparelCheck(p)).length})`,
              },
              {
                id: 'plinth',
                label: `Display Aksesoris (${products.filter((p) => !isApparelCheck(p)).length})`,
              },
              {
                id: 'unassigned',
                label: `Belum Diatur (${
                  products.filter((p) => !Array.isArray(p.hero_tags) || p.hero_tags.length === 0)
                    .length
                })`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setZoneFilter(tab.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                  zoneFilter === tab.id
                    ? 'bg-neutral-950 text-white border-neutral-950'
                    : 'bg-white text-neutral-700 border-stone-300 hover:border-neutral-950'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama produk..."
              className="w-full bg-white border border-stone-300 rounded-full pl-8 pr-3 py-1.5 text-xs text-neutral-900"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <p className="text-xs font-semibold text-stone-500 p-4">Memuat daftar produk...</p>
      ) : (
        <div className="space-y-3">
          {filteredProducts.map((prod) => {
            const isRack = isApparelCheck(prod);
            const activeTags = Array.isArray(prod.hero_tags) ? prod.hero_tags : [];
            const isSavingThis = savingId === prod.id;

            return (
              <div
                key={prod.id}
                className="bg-[#FAF9F6] border border-stone-200/90 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-white border border-stone-200 p-1.5 flex items-center justify-center shrink-0">
                    <img
                      src={prod.image_url}
                      alt={prod.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {isRack ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                          <Shirt className="w-3 h-3" /> Rak Pakaian
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                          <Gem className="w-3 h-3" /> Display Aksesoris
                        </span>
                      )}
                      {isSavingThis && (
                        <span className="text-[10px] font-bold text-emerald-700">
                          Menyimpan...
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm font-extrabold text-neutral-950 truncate mt-1">
                      {prod.name}
                    </p>
                    <p className="text-[11px] text-stone-500 truncate">{prod.category}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {MARVEL_HEROES.map((hero) => {
                    const checked = activeTags.includes(hero.id);
                    return (
                      <button
                        key={hero.id}
                        type="button"
                        onClick={() => handleToggleHeroTag(prod, hero.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                          checked
                            ? 'bg-[#9E211F] text-white border-[#9E211F]'
                            : 'bg-white hover:bg-stone-100 text-neutral-700 border-stone-300'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3" />}
                        {hero.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
