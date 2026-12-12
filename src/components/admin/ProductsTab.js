'use client';
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Pencil, Trash2, Sparkles, Plus, Ticket } from 'lucide-react';
import {
  SAMPLE_15_PRODUCTS,
  parseCategoryAndTag,
  isPlinthDisplayTarget,
} from '@/utils/adminConstants';

export default function ProductsTab({
  totalProductCount,
  filteredProducts,
  onOpenAddModal,
  onOpenEditModal,
  onReload,
}) {
  const [seeding, setSeeding] = useState(false);
  const [orders, setOrders] = useState([]);
  const [orderItems, setOrderItems] = useState([]);

  useEffect(() => {
    let isMounted = true;

    const loadSalesMetrics = async () => {
      const [ordRes, itemRes] = await Promise.all([
        supabase.from('orders').select('*'),
        supabase.from('order_items').select('*'),
      ]);

      if (!isMounted) return;
      if (ordRes.data) setOrders(ordRes.data);
      if (itemRes.data) setOrderItems(itemRes.data);
    };

    loadSalesMetrics();

    return () => {
      isMounted = false;
    };
  }, [totalProductCount, filteredProducts.length]);

  const salesStatsByProduct = useMemo(() => {
    const validOrders = orders.filter(
      (o) => !['Dibatalkan', 'Retur Disetujui'].includes(o.order_status)
    );
    const validOrderIds = new Set(validOrders.map((o) => o.id));
    const voucherOrderIds = new Set(
      validOrders
        .filter((o) => o.voucher_code && String(o.voucher_code).trim() !== '')
        .map((o) => o.id)
    );

    const stats = {};
    for (const item of orderItems) {
      if (!validOrderIds.has(item.order_id)) continue;
      const pid = item.product_id;
      if (!stats[pid]) {
        stats[pid] = { sold: 0, voucherSold: 0 };
      }
      const qty = Number(item.quantity || 0);
      stats[pid].sold += qty;
      if (voucherOrderIds.has(item.order_id)) {
        stats[pid].voucherSold += qty;
      }
    }

    return stats;
  }, [orders, orderItems]);

  const handleSeed15Products = async () => {
    setSeeding(true);
    const { error } = await supabase.from('products').insert(SAMPLE_15_PRODUCTS);
    setSeeding(false);
    if (error) return alert(`Gagal mengisi produk: ${error.message}`);
    alert('15 produk katalog berhasil ditambahkan!');
    onReload();
  };

  const handleDeleteProduct = async (id) => {
    if (!confirm('Hapus produk ini dari katalog?')) return;

    await supabase.from('wishlists').delete().eq('product_id', id);
    await supabase.from('reviews').delete().eq('product_id', id);
    await supabase.from('order_items').delete().eq('product_id', id);

    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) {
      return alert(`Gagal menghapus produk: ${error.message}`);
    }

    alert('Produk berhasil dihapus dari katalog.');
    onReload();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-neutral-950">
            Kelola Produk &amp; Stok ({filteredProducts.length})
          </h2>
          <p className="text-xs text-stone-500">
            Atur foto transparan, stok per ukuran &amp; warna, titik tempel hanger baju, posisi boks aksesoris, dan video demo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {totalProductCount < 15 && (
            <button
              type="button"
              onClick={handleSeed15Products}
              disabled={seeding}
              className="border border-stone-300 bg-white hover:bg-stone-100 text-neutral-800 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Sparkles className="w-4 h-4 text-amber-600" />
              {seeding ? 'Mengisi...' : 'Isi 15 Produk Contoh (1-Klik)'}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAddModal}
            className="bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl px-4 py-2.5 text-xs font-semibold shadow-2xs flex items-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" /> Tambah Produk Baru
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
        {filteredProducts.map((p) => {
          const { base } = parseCategoryAndTag(p.category);
          const onPlinth = isPlinthDisplayTarget(p.display_zone, base);
          const slotNum = p.plinth_config?.slot;
          const cardSizes = Array.isArray(p.size_stocks) ? p.size_stocks : [];
          const cardColors = Array.isArray(p.color_stocks) ? p.color_stocks : [];

          const prodSales = salesStatsByProduct[p.id] || { sold: 0, voucherSold: 0 };
          const soldCount = prodSales.sold;
          const voucherSoldCount = prodSales.voucherSold;
          const remainingStock = Number(p.stock || 0);
          const initialStock = Math.max(
            Number(p.initial_stock ?? remainingStock + soldCount),
            remainingStock + soldCount
          );

          return (
            <div
              key={p.id}
              className="bg-[#FAF9F6] rounded-2xl border border-stone-200/90 p-4 hover:shadow-md transition flex flex-col justify-between space-y-3"
            >
              {/* Tinggi kotak dikunci & overflow-hidden agar foto tinggi tidak merusak proporsi */}
              <div className="bg-[#EAE8E4]/75 rounded-xl h-56 sm:h-60 w-full overflow-hidden flex items-center justify-center p-4 relative">
                <img
                  src={p.image_url}
                  alt={p.name}
                  className="max-h-full max-w-full w-auto h-auto object-contain drop-shadow-sm"
                />

                <span
                  className={`absolute top-2.5 right-2.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                    onPlinth
                      ? 'bg-[#C93B38]/10 text-[#9E211F] border-[#C93B38]/30'
                      : 'bg-white/90 text-stone-700 border-stone-300/80'
                  }`}
                >
                  {onPlinth
                    ? slotNum
                      ? `Boks #${String(slotNum).padStart(2, '0')}`
                      : 'Boks Aksesoris'
                    : 'Rak Baju'}
                </span>

                {p.video_url && (
                  <span className="absolute top-2.5 left-2.5 bg-neutral-950 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                    Video
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <div>
                  <h3 className="font-semibold text-neutral-950 text-sm line-clamp-1">
                    {p.name}
                  </h3>
                  <p className="text-neutral-700 font-semibold text-sm">
                    Rp {Number(p.price).toLocaleString('id-ID')}
                  </p>
                </div>

                {/* Ringkasan Stok Awal, Terjual & Sisa Stok */}
                <div className="grid grid-cols-3 gap-1.5 bg-white border border-stone-200/80 rounded-xl p-2 text-center">
                  <div>
                    <p className="text-[10px] font-medium text-stone-500">Stok Awal</p>
                    <p className="text-xs font-extrabold text-neutral-900 mt-0.5">
                      {initialStock}
                    </p>
                  </div>
                  <div className="border-x border-stone-200/80">
                    <p className="text-[10px] font-medium text-stone-500">Terjual</p>
                    <p
                      className={`text-xs font-extrabold mt-0.5 ${
                        soldCount > 0 ? 'text-emerald-700' : 'text-stone-600'
                      }`}
                    >
                      {soldCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-medium text-stone-500">Sisa Stok</p>
                    <p
                      className={`text-xs font-extrabold mt-0.5 ${
                        remainingStock > 0 ? 'text-neutral-950' : 'text-red-600'
                      }`}
                    >
                      {remainingStock}
                    </p>
                  </div>
                </div>

                {voucherSoldCount > 0 && (
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#9E211F] bg-[#9E211F]/10 border border-[#9E211F]/20 px-2.5 py-1 rounded-lg">
                    <Ticket className="w-3 h-3 shrink-0" />
                    <span>{voucherSoldCount} unit dibeli pakai voucher</span>
                  </div>
                )}

                {(cardSizes.length > 0 || cardColors.length > 0) && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {cardSizes.map((sz, i) => (
                      <span
                        key={`${sz.size}-${i}`}
                        className="text-[10px] font-semibold bg-stone-200/75 text-neutral-800 px-2 py-0.5 rounded-md"
                      >
                        {sz.size}: {sz.stock}
                      </span>
                    ))}
                    {cardColors.map((clr, i) => (
                      <span
                        key={`${clr.name}-${i}`}
                        title={`${clr.name}: ${clr.stock} unit`}
                        className="inline-flex items-center gap-1 text-[10px] font-semibold bg-white border border-stone-300/80 text-neutral-800 px-2 py-0.5 rounded-full"
                      >
                        <span
                          className="w-2 h-2 rounded-full border border-stone-400/80"
                          style={{ backgroundColor: clr.hex || '#171717' }}
                        />
                        {clr.name}: {clr.stock}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-stone-200/80 flex items-center justify-between text-xs">
                <span className="text-stone-600 font-medium truncate pr-2">
                  {p.category}
                </span>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenEditModal(p)}
                    title="Edit & Atur Display"
                    className="p-2 rounded-lg bg-stone-200/70 hover:bg-neutral-950 text-neutral-800 hover:text-white transition"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteProduct(p.id)}
                    title="Hapus Produk"
                    className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}