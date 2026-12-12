'use client';
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Package, Ticket, TrendingUp, Users } from 'lucide-react';

export default function CatalogVoucherInsights() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [orderItems, setOrderItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      const [prodRes, ordRes, itemRes] = await Promise.all([
        supabase.from('products').select('*').order('created_at', { ascending: false }),
        supabase.from('orders').select('*'),
        supabase.from('order_items').select('*'),
      ]);

      setProducts(prodRes.data || []);
      setOrders(ordRes.data || []);
      setOrderItems(itemRes.data || []);
      setLoading(false);
    };

    fetchAnalytics();
  }, []);

  const analytics = useMemo(() => {
    // 1. Filter pesanan sah (bukan dibatalkan/retur)
    const validOrders = orders.filter(
      (o) => !['Dibatalkan', 'Retur Disetujui'].includes(o.order_status)
    );
    const validOrderIds = new Set(validOrders.map((o) => o.id));

    // 2. Hitung terjual per produk
    const soldMap = {};
    for (const item of orderItems) {
      if (!validOrderIds.has(item.order_id)) continue;
      soldMap[item.product_id] = (soldMap[item.product_id] || 0) + Number(item.quantity || 0);
    }

    const productStats = products.map((p) => {
      const sold = soldMap[p.id] || 0;
      const remaining = Number(p.stock || 0);
      const initial = Math.max(Number(p.initial_stock ?? remaining + sold), remaining + sold);
      return {
        ...p,
        initialStock: initial,
        soldCount: sold,
        remainingStock: remaining,
      };
    });

    // 3. Filter pesanan yang menggunakan voucher
    const voucherOrders = validOrders.filter(
      (o) => o.voucher_code && String(o.voucher_code).trim() !== ''
    );
    const voucherOrderIds = new Set(voucherOrders.map((o) => o.id));
    const uniqueVoucherUsers = new Set(voucherOrders.map((o) => o.user_id).filter(Boolean)).size;

    // 4. Rincian pemakaian per kode voucher
    const codeUsageMap = {};
    for (const ord of voucherOrders) {
      const code = String(ord.voucher_code).trim().toUpperCase();
      if (!codeUsageMap[code]) {
        codeUsageMap[code] = { code, uses: 0, users: new Set(), totalDiscount: 0 };
      }
      codeUsageMap[code].uses += 1;
      if (ord.user_id) codeUsageMap[code].users.add(ord.user_id);
      codeUsageMap[code].totalDiscount += Number(ord.discount_amount || 0);
    }

    const voucherBreakdown = Object.values(codeUsageMap)
      .map((entry) => ({
        ...entry,
        uniqueUsers: entry.users.size,
      }))
      .sort((a, b) => b.uses - a.uses);

    // 5. Produk yang paling banyak dibeli menggunakan voucher
    const voucherProductMap = {};
    const productLookup = Object.fromEntries(products.map((p) => [p.id, p]));

    for (const item of orderItems) {
      if (!voucherOrderIds.has(item.order_id)) continue;
      const prod = productLookup[item.product_id];
      if (!voucherProductMap[item.product_id]) {
        voucherProductMap[item.product_id] = {
          productId: item.product_id,
          name: prod?.name || 'Produk Terhapus',
          imageUrl: prod?.image_url || '',
          category: prod?.category || '-',
          qtyWithVoucher: 0,
          orderCount: new Set(),
        };
      }
      voucherProductMap[item.product_id].qtyWithVoucher += Number(item.quantity || 0);
      voucherProductMap[item.product_id].orderCount.add(item.order_id);
    }

    const topVoucherProducts = Object.values(voucherProductMap)
      .map((entry) => ({
        ...entry,
        transactions: entry.orderCount.size,
      }))
      .sort((a, b) => b.qtyWithVoucher - a.qtyWithVoucher);

    return {
      productStats,
      totalVoucherUses: voucherOrders.length,
      uniqueVoucherUsers,
      voucherBreakdown,
      topVoucherProducts,
    };
  }, [products, orders, orderItems]);

  if (loading) {
    return (
      <div className="p-6 text-xs font-semibold text-stone-500">
        Memuat statistik stok produk dan pemakaian voucher...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* BAGIAN 1: RINGKASAN PEMAKAIAN VOUCHER & PRODUK TERBANYAK PAKAI VOUCHER */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Kartu Statistik Pemakaian Voucher */}
        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Ticket className="w-4 h-4 text-[#9E211F]" />
            <h3 className="text-sm font-extrabold text-neutral-950">
              Statistik Pemakaian Voucher
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-stone-50 border border-stone-200/80 rounded-xl p-3">
              <p className="text-[11px] font-semibold text-stone-500">Total Dipakai</p>
              <p className="text-xl font-extrabold text-neutral-950 mt-0.5">
                {analytics.totalVoucherUses}x
              </p>
            </div>
            <div className="bg-stone-50 border border-stone-200/80 rounded-xl p-3">
              <p className="text-[11px] font-semibold text-stone-500 flex items-center gap-1">
                <Users className="w-3 h-3" /> Pembeli Unik
              </p>
              <p className="text-xl font-extrabold text-neutral-950 mt-0.5">
                {analytics.uniqueVoucherUsers} Orang
              </p>
            </div>
          </div>

          {analytics.voucherBreakdown.length === 0 ? (
            <p className="text-xs text-stone-500">Belum ada transaksi yang menggunakan voucher.</p>
          ) : (
            <div className="space-y-2 pt-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Rincian per Kode Promo
              </p>
              {analytics.voucherBreakdown.map((v) => (
                <div
                  key={v.code}
                  className="flex items-center justify-between text-xs bg-stone-50 px-3 py-2 rounded-xl border border-stone-200/70"
                >
                  <span className="font-mono font-bold text-neutral-900">{v.code}</span>
                  <span className="text-stone-600 font-semibold">
                    {v.uses}x dipakai ({v.uniqueUsers} orang)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Kartu Produk Paling Sering Dibeli dengan Voucher */}
        <div className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#9E211F]" />
            <h3 className="text-sm font-extrabold text-neutral-950">
              Produk Terbanyak Dibeli Menggunakan Voucher
            </h3>
          </div>

          {analytics.topVoucherProducts.length === 0 ? (
            <p className="text-xs text-stone-500">
              Belum ada data produk yang dibeli menggunakan voucher.
            </p>
          ) : (
            <div className="space-y-2.5">
              {analytics.topVoucherProducts.slice(0, 5).map((item, idx) => (
                <div
                  key={item.productId}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-stone-50 border border-stone-200/70"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-neutral-950 text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-9 h-9 rounded-lg object-contain bg-white border border-stone-200 p-0.5 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-neutral-950 truncate">{item.name}</p>
                      <p className="text-[11px] text-stone-500">{item.category}</p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-xs font-extrabold text-[#9E211F]">
                      {item.qtyWithVoucher} unit terjual
                    </p>
                    <p className="text-[11px] text-stone-500">
                      di {item.transactions} transaksi voucher
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* BAGIAN 2: TABEL STOK AWAL, TERJUAL & SISA STOK PER PRODUK */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Package className="w-4 h-4 text-neutral-900" />
          <h3 className="text-sm font-extrabold text-neutral-950">
            Rekap Stok Awal &amp; Penjualan per Produk
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-[11px] uppercase tracking-wider text-stone-500">
                <th className="py-2.5 pr-4">Produk</th>
                <th className="py-2.5 px-3 text-center">Stok Awal</th>
                <th className="py-2.5 px-3 text-center">Terjual</th>
                <th className="py-2.5 pl-3 text-center">Sisa Stok</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {analytics.productStats.map((prod) => (
                <tr key={prod.id} className="hover:bg-stone-50/80">
                  <td className="py-3 pr-4 font-bold text-neutral-900">{prod.name}</td>
                  <td className="py-3 px-3 text-center font-semibold text-stone-700">
                    {prod.initialStock} unit
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-extrabold">
                      {prod.soldCount} terjual
                    </span>
                  </td>
                  <td className="py-3 pl-3 text-center">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full font-bold ${
                        prod.remainingStock > 0
                          ? 'bg-stone-100 text-neutral-900'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {prod.remainingStock} tersisa
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}