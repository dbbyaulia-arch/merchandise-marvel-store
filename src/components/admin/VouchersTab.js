'use client';
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Ticket, Users, TrendingUp, ShoppingBag, Trash2 } from 'lucide-react';

export default function VouchersTab({ vouchers = [], onReload }) {
  const [newVoucher, setNewVoucher] = useState({ code: '', discount_amount: '15000' });
  const [orders, setOrders] = useState([]);
  const [orderItems, setOrderItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    const loadVoucherAnalytics = async () => {
      setLoadingStats(true);
      const [ordRes, itemRes, prodRes] = await Promise.all([
        supabase.from('orders').select('*'),
        supabase.from('order_items').select('*'),
        supabase.from('products').select('id, name, image_url, category'),
      ]);

      setOrders(ordRes.data || []);
      setOrderItems(itemRes.data || []);
      setProducts(prodRes.data || []);
      setLoadingStats(false);
    };

    loadVoucherAnalytics();
  }, [vouchers]);

  const handleAddVoucher = async (e) => {
    e.preventDefault();
    const cleanCode = newVoucher.code.toUpperCase().trim();
    if (!cleanCode) return;

    const { error } = await supabase.from('vouchers').insert([
      {
        code: cleanCode,
        discount_amount: Number(newVoucher.discount_amount || 0),
        is_active: true,
      },
    ]);
    if (error) return alert(`Gagal menambah voucher: ${error.message}`);
    setNewVoucher({ code: '', discount_amount: '15000' });
    if (onReload) onReload();
  };

  const deleteVoucher = async (id, code) => {
    if (!confirm(`Hapus kode voucher "${code}"?`)) return;
    const { error } = await supabase.from('vouchers').delete().eq('id', id);
    if (error) return alert(`Gagal menghapus voucher: ${error.message}`);
    if (onReload) onReload();
  };

  const analytics = useMemo(() => {
    const validOrders = orders.filter(
      (o) => !['Dibatalkan', 'Retur Disetujui'].includes(o.order_status)
    );

    const voucherOrders = validOrders.filter(
      (o) => o.voucher_code && String(o.voucher_code).trim() !== ''
    );

    const voucherOrderMap = Object.fromEntries(voucherOrders.map((o) => [o.id, o]));
    const productLookup = Object.fromEntries(products.map((p) => [p.id, p]));

    const uniqueUsers = new Set(
      voucherOrders.map((o) => o.user_id).filter(Boolean)
    ).size;

    const totalDiscountGiven = voucherOrders.reduce(
      (sum, o) => sum + Number(o.discount_amount || 0),
      0
    );

    // Hitung statistik per kode voucher & produk terlaris per kode
    const perCodeStats = {};
    for (const ord of voucherOrders) {
      const code = String(ord.voucher_code).trim().toUpperCase();
      if (!perCodeStats[code]) {
        perCodeStats[code] = {
          uses: 0,
          users: new Set(),
          totalDiscount: 0,
          productQty: {},
        };
      }
      perCodeStats[code].uses += 1;
      if (ord.user_id) perCodeStats[code].users.add(ord.user_id);
      perCodeStats[code].totalDiscount += Number(ord.discount_amount || 0);
    }

    // Hitung akumulasi produk yang dibeli menggunakan voucher
    const productStatsMap = {};

    for (const item of orderItems) {
      const ord = voucherOrderMap[item.order_id];
      if (!ord) continue;

      const code = String(ord.voucher_code).trim().toUpperCase();
      const qty = Number(item.quantity || 0);
      const prod = productLookup[item.product_id];
      const prodName = prod?.name || 'Produk Terhapus';

      if (perCodeStats[code]) {
        perCodeStats[code].productQty[prodName] =
          (perCodeStats[code].productQty[prodName] || 0) + qty;
      }

      if (!productStatsMap[item.product_id]) {
        productStatsMap[item.product_id] = {
          productId: item.product_id,
          name: prodName,
          imageUrl: prod?.image_url || '',
          category: prod?.category || '-',
          qtyWithVoucher: 0,
          orderIds: new Set(),
          usedCodes: new Set(),
        };
      }

      productStatsMap[item.product_id].qtyWithVoucher += qty;
      productStatsMap[item.product_id].orderIds.add(item.order_id);
      productStatsMap[item.product_id].usedCodes.add(code);
    }

    const topProducts = Object.values(productStatsMap)
      .map((entry) => ({
        ...entry,
        transactionCount: entry.orderIds.size,
        codesList: Array.from(entry.usedCodes),
      }))
      .sort((a, b) => b.qtyWithVoucher - a.qtyWithVoucher);

    return {
      totalUses: voucherOrders.length,
      uniqueUsers,
      totalDiscountGiven,
      perCodeStats,
      topProducts,
    };
  }, [orders, orderItems, products]);

  return (
    <div className="space-y-6">
      {/* KARTU 1: FORM TAMBAH VOUCHER & DAFTAR KODE */}
      <div className="bg-[#FAF9F6] rounded-2xl border border-stone-200/90 p-6 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-neutral-950">
            Kelola Kode Voucher Diskon
          </h2>
          <span className="text-xs font-semibold text-stone-500">
            {vouchers.length} kode aktif
          </span>
        </div>

        <form onSubmit={handleAddVoucher} className="flex flex-wrap gap-3">
          <input
            required
            placeholder="Kode Voucher (misal: MARVEL20K)"
            value={newVoucher.code}
            onChange={(e) => setNewVoucher({ ...newVoucher, code: e.target.value })}
            className="border border-stone-300 bg-white text-neutral-950 font-medium placeholder:text-stone-400 p-2.5 rounded-xl text-sm uppercase"
          />
          <input
            required
            type="text"
            inputMode="numeric"
            placeholder="Nominal Potongan (Rp)"
            value={newVoucher.discount_amount}
            onChange={(e) =>
              setNewVoucher({
                ...newVoucher,
                discount_amount: e.target.value.replace(/\D/g, ''),
              })
            }
            className="border border-stone-300 bg-white text-neutral-950 font-medium placeholder:text-stone-400 p-2.5 rounded-xl text-sm w-48"
          />
          <button className="bg-neutral-950 hover:bg-neutral-800 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer">
            + Tambah Voucher
          </button>
        </form>

        {/* Daftar Voucher Beserta Statistik Pemakaian per Kode */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
          {vouchers.map((v) => {
            const cleanCode = String(v.code || '').trim().toUpperCase();
            const stat = analytics.perCodeStats[cleanCode];
            const uses = stat?.uses || 0;
            const userCount = stat?.users?.size || 0;

            let topProductForCode = null;
            if (stat?.productQty) {
              const sortedProds = Object.entries(stat.productQty).sort(
                (a, b) => b[1] - a[1]
              );
              if (sortedProds.length > 0) {
                topProductForCode = `${sortedProds[0][0]} (${sortedProds[0][1]}x)`;
              }
            }

            return (
              <div
                key={v.id}
                className="bg-white border border-stone-200/90 rounded-2xl p-4 flex flex-col justify-between gap-3 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block font-mono text-sm font-extrabold text-neutral-950 bg-stone-100 border border-stone-200 px-2.5 py-0.5 rounded-lg">
                      {cleanCode}
                    </span>
                    <p className="text-xs font-bold text-[#9E211F] mt-1.5">
                      Potongan Rp {Number(v.discount_amount).toLocaleString('id-ID')}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteVoucher(v.id, cleanCode)}
                    title="Hapus Voucher"
                    className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="pt-2.5 border-t border-stone-100 space-y-1 text-[11px] text-stone-600">
                  <div className="flex items-center justify-between">
                    <span>Total Dipakai:</span>
                    <span className="font-bold text-neutral-900">
                      {uses}x ({userCount} orang)
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="shrink-0">Produk Terbanyak:</span>
                    <span className="min-w-0 font-semibold text-neutral-800 text-right truncate">
                      {topProductForCode || 'Belum ada'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* KARTU 2: ANALITIK PENGGUNA VOUCHER & PRODUK TERBANYAK PAKAI VOUCHER */}
      <div className="bg-[#FAF9F6] rounded-2xl border border-stone-200/90 p-6 shadow-2xs space-y-5">
        <div className="flex items-center gap-2">
          <Ticket className="w-5 h-5 text-[#9E211F]" />
          <h3 className="text-base font-extrabold text-neutral-950">
            Statistik Pengguna &amp; Produk dengan Voucher
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="bg-white border border-stone-200/90 rounded-xl p-4">
            <p className="text-xs font-semibold text-stone-500 flex items-center gap-1.5">
              <ShoppingBag className="w-3.5 h-3.5 text-stone-700" />
              Total Transaksi Pakai Voucher
            </p>
            <p className="text-2xl font-extrabold text-neutral-950 mt-1">
              {loadingStats ? '...' : `${analytics.totalUses} Transaksi`}
            </p>
          </div>

          <div className="bg-white border border-stone-200/90 rounded-xl p-4">
            <p className="text-xs font-semibold text-stone-500 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-stone-700" />
              Jumlah Pembeli Pakai Voucher
            </p>
            <p className="text-2xl font-extrabold text-neutral-950 mt-1">
              {loadingStats ? '...' : `${analytics.uniqueUsers} Orang`}
            </p>
          </div>

          <div className="bg-white border border-stone-200/90 rounded-xl p-4">
            <p className="text-xs font-semibold text-stone-500 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-[#9E211F]" />
              Total Diskon Tersalurkan
            </p>
            <p className="text-2xl font-extrabold text-[#9E211F] mt-1">
              {loadingStats
                ? '...'
                : `Rp ${analytics.totalDiscountGiven.toLocaleString('id-ID')}`}
            </p>
          </div>
        </div>

        <div className="space-y-3 pt-1">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-stone-600">
            Produk yang Paling Sering Dibeli Menggunakan Voucher
          </h4>

          {loadingStats ? (
            <p className="text-xs text-stone-500">Memuat data produk...</p>
          ) : analytics.topProducts.length === 0 ? (
            <p className="text-xs text-stone-500 bg-white border border-stone-200/80 rounded-xl p-4">
              Belum ada pesanan yang menggunakan kode voucher.
            </p>
          ) : (
            <div className="space-y-2.5">
              {analytics.topProducts.map((item, idx) => (
                <div
                  key={item.productId}
                  className="bg-white border border-stone-200/90 rounded-xl p-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-neutral-950 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-10 h-10 rounded-lg object-contain bg-stone-50 border border-stone-200 p-1 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-neutral-950 truncate">
                        {item.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className="text-[11px] text-stone-500">{item.category}</span>
                        {item.codesList.map((c) => (
                          <span
                            key={c}
                            className="font-mono text-[10px] font-bold bg-stone-100 text-stone-700 border border-stone-200 px-1.5 py-0.2 rounded"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 ml-auto">
                    <p className="text-xs sm:text-sm font-extrabold text-[#9E211F]">
                      {item.qtyWithVoucher} unit terjual
                    </p>
                    <p className="text-[11px] text-stone-500">
                      dari {item.transactionCount} transaksi ber-voucher
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}