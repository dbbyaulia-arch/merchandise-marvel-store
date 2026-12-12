'use client';
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Ticket, Users, TrendingUp, ShoppingBag, Trash2, Package } from 'lucide-react';

export default function VouchersTab({ vouchers = [], onReload }) {
  const [newVoucher, setNewVoucher] = useState({
    code: '',
    discount_amount: '15000',
    product_id: '',
  });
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
        supabase
          .from('products')
          .select('id, name, price, image_url, category')
          .order('name', { ascending: true }),
      ]);

      setOrders(ordRes.data || []);
      setOrderItems(itemRes.data || []);
      setProducts(prodRes.data || []);
      setLoadingStats(false);
    };

    loadVoucherAnalytics();
  }, [vouchers]);

  const productLookup = useMemo(
    () => Object.fromEntries(products.map((p) => [p.id, p])),
    [products]
  );

  const handleAddVoucher = async (e) => {
    e.preventDefault();
    const cleanCode = newVoucher.code.toUpperCase().trim();
    if (!cleanCode) return;
    if (!newVoucher.product_id) {
      return alert('Pilih 1 produk target yang berhak menggunakan voucher ini.');
    }

    const { error } = await supabase.from('vouchers').insert([
      {
        code: cleanCode,
        discount_amount: Number(newVoucher.discount_amount || 0),
        product_id: newVoucher.product_id,
        is_active: true,
      },
    ]);
    if (error) return alert(`Gagal menambah voucher: ${error.message}`);

    setNewVoucher({ code: '', discount_amount: '15000', product_id: '' });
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

    const uniqueUsers = new Set(
      voucherOrders.map((o) => o.user_id).filter(Boolean)
    ).size;

    const totalDiscountGiven = voucherOrders.reduce(
      (sum, o) => sum + Number(o.discount_amount || 0),
      0
    );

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
  }, [orders, orderItems, productLookup]);

  return (
    <div className="space-y-6">
      {/* KARTU 1: FORM TAMBAH VOUCHER (1 VOUCHER = 1 PRODUK, 1X KLAIM PER AKUN) */}
      <div className="bg-[#FAF9F6] rounded-2xl border border-stone-200/90 p-6 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-neutral-950">
              Kelola Kode Voucher Diskon
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Setiap akun hanya dapat mengklaim &amp; memakai voucher 1 kali, dan setiap voucher khusus untuk 1 produk saja.
            </p>
          </div>
          <span className="text-xs font-semibold text-stone-500">
            {vouchers.length} kode aktif
          </span>
        </div>

        <form onSubmit={handleAddVoucher} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            required
            placeholder="Kode Voucher (misal: MARVEL20K)"
            value={newVoucher.code}
            onChange={(e) => setNewVoucher({ ...newVoucher, code: e.target.value })}
            className="sm:col-span-3 border border-stone-300 bg-white text-neutral-950 font-medium placeholder:text-stone-400 p-2.5 rounded-xl text-sm uppercase"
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
            className="sm:col-span-3 border border-stone-300 bg-white text-neutral-950 font-medium placeholder:text-stone-400 p-2.5 rounded-xl text-sm"
          />

          <select
            required
            value={newVoucher.product_id}
            onChange={(e) => setNewVoucher({ ...newVoucher, product_id: e.target.value })}
            className="sm:col-span-4 border border-stone-300 bg-white text-neutral-950 font-medium p-2.5 rounded-xl text-sm"
          >
            <option value="">-- Pilih 1 Produk Khusus Voucher --</option>
            {products.map((prod) => (
              <option key={prod.id} value={prod.id}>
                {prod.name} (Rp {Number(prod.price).toLocaleString('id-ID')})
              </option>
            ))}
          </select>

          <button className="sm:col-span-2 bg-neutral-950 hover:bg-neutral-800 text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer">
            + Tambah
          </button>
        </form>

        {/* Daftar Voucher Beserta Produk Target & Statistik Pemakaian */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
          {vouchers.map((v) => {
            const cleanCode = String(v.code || '').trim().toUpperCase();
            const stat = analytics.perCodeStats[cleanCode];
            const uses = stat?.uses || 0;
            const userCount = stat?.users?.size || 0;
            const targetProduct = v.product_id ? productLookup[v.product_id] : null;

            return (
              <div
                key={v.id}
                className="bg-white border border-stone-200/90 rounded-2xl p-4 flex flex-col justify-between gap-3 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="inline-block font-mono text-sm font-extrabold text-neutral-950 bg-stone-100 border border-stone-200 px-2.5 py-0.5 rounded-lg">
                      {cleanCode}
                    </span>
                    <p className="text-xs font-bold text-[#9E211F] mt-1.5">
                      Potongan Rp {Number(v.discount_amount).toLocaleString('id-ID')}
                    </p>
                    <p className="text-[11px] font-semibold text-neutral-700 mt-1 flex items-center gap-1 truncate">
                      <Package className="w-3 h-3 text-stone-500 shrink-0" />
                      <span className="truncate">
                        {targetProduct
                          ? `Khusus: ${targetProduct.name}`
                          : 'Belum terikat produk'}
                      </span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteVoucher(v.id, cleanCode)}
                    title="Hapus Voucher"
                    className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="pt-2.5 border-t border-stone-100 space-y-1 text-[11px] text-stone-600">
                  <div className="flex items-center justify-between">
                    <span>Total Dipakai:</span>
                    <span className="font-bold text-neutral-900">
                      {uses}x ({userCount} akun)
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Batas Klaim:</span>
                    <span className="font-semibold text-neutral-800">
                      1x / Akun • 1 Unit Produk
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