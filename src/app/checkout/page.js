'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  MapPin,
  Truck,
  CreditCard,
  ShieldCheck,
  Ticket,
  ShoppingBag,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import CheckoutPinMap from '@/components/CheckoutPinMap';

const computeSyncedTotalStock = (sizes = [], colors = [], fallbackStock = 0) => {
  const validSizes = Array.isArray(sizes) ? sizes : [];
  const validColors = Array.isArray(colors) ? colors : [];
  const sizeSum = validSizes.reduce((sum, item) => sum + Number(item.stock || 0), 0);
  const colorSum = validColors.reduce((sum, item) => sum + Number(item.stock || 0), 0);

  if (validSizes.length > 0 && validColors.length > 0) {
    return Math.max(sizeSum, colorSum);
  }
  if (validSizes.length > 0) {
    return sizeSum;
  }
  if (validColors.length > 0) {
    return colorSum;
  }
  return Math.max(0, Number(fallbackStock || 0));
};

export default function CheckoutPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [shippingCourier, setShippingCourier] = useState('JNE Reguler');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingLat, setShippingLat] = useState(-7.2575);
  const [shippingLng, setShippingLng] = useState(112.7521);
  const [paymentMethod, setPaymentMethod] = useState('Mayar Sandbox (QRIS / VA / E-Wallet)');

  const [voucherCode, setVoucherCode] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState(null);

  const shippingCost =
    shippingCourier === 'SiCepat' ? 14000 : shippingCourier === 'J&T Express' ? 13000 : 12000;

  useEffect(() => {
    const savedCart = JSON.parse(
      localStorage.getItem('cart') || localStorage.getItem('tokokita_cart') || '[]'
    );
    setCartItems(savedCart);

    try {
      const copiedVoucher = localStorage.getItem('selected_voucher_code');
      if (copiedVoucher) {
        setVoucherCode(copiedVoucher.toUpperCase());
      }
    } catch {}

    const loadUser = async () => {
      const { data } = await supabase.auth.getUser();
      if (data?.user) {
        setUser(data.user);
        setCustomerEmail(data.user.email || '');
        setCustomerName(
          data.user.user_metadata?.full_name || data.user.email?.split('@')[0] || ''
        );
      }
    };
    loadUser();
  }, []);

  const handleRemoveVoucher = () => {
    setAppliedVoucher(null);
    setVoucherCode('');
    try {
      localStorage.removeItem('selected_voucher_code');
    } catch {}
  };

  const handleApplyVoucher = async () => {
    if (!user) {
      alert('Silakan login terlebih dahulu untuk menggunakan voucher.');
      router.push('/login');
      return;
    }

    const clean = voucherCode.trim().toUpperCase();
    if (!clean) {
      handleRemoveVoucher();
      return;
    }

    const { data, error } = await supabase
      .from('vouchers')
      .select('*')
      .eq('code', clean)
      .eq('is_active', true)
      .maybeSingle();

    if (error || !data) {
      alert('Kode voucher tidak ditemukan atau sudah tidak berlaku.');
      handleRemoveVoucher();
      return;
    }

    // 1. Cek apakah akun sudah pernah memakai voucher ini sebelumnya (maks. 1x per akun)
    const [{ data: pastOrders }, { data: existingClaim }] = await Promise.all([
      supabase
        .from('orders')
        .select('id, order_status')
        .eq('user_id', user.id)
        .eq('voucher_code', clean),
      supabase
        .from('voucher_claims')
        .select('id, is_used')
        .eq('user_id', user.id)
        .eq('voucher_code', clean)
        .maybeSingle(),
    ]);

    const hasValidPastOrder = (pastOrders || []).some(
      (o) => !['Dibatalkan', 'Retur Disetujui'].includes(o.order_status)
    );

    if (hasValidPastOrder || existingClaim?.is_used) {
      alert(
        `Akun Anda sudah pernah menggunakan voucher ${clean}. Anda tetap bisa lanjut checkout produk ini tanpa voucher.`
      );
      handleRemoveVoucher();
      return;
    }

    // 2. Cek apakah voucher terikat pada 1 produk tertentu dan produk tersebut ada di keranjang
    let targetCartItem = null;
    if (data.product_id) {
      targetCartItem = cartItems.find((item) => item.id === data.product_id);
      if (!targetCartItem) {
        const { data: targetProd } = await supabase
          .from('products')
          .select('name')
          .eq('id', data.product_id)
          .maybeSingle();

        alert(
          `Voucher ${clean} hanya dapat digunakan untuk produk: "${
            targetProd?.name || 'Produk Tertentu'
          }".`
        );
        handleRemoveVoucher();
        return;
      }
    } else if (cartItems.length > 0) {
      targetCartItem = cartItems[0];
    }

    if (!targetCartItem) {
      alert('Keranjang belanja Anda masih kosong.');
      return;
    }

    // Batasi potongan maksimal sebesar harga 1 unit dari 1 produk target saja
    const rawDiscount = Number(data.discount_amount ?? data.discount_value ?? 0);
    const cappedSingleProductDiscount = Math.min(rawDiscount, Number(targetCartItem.price || 0));

    setVoucherCode(data.code.toUpperCase());
    setAppliedVoucher({
      ...data,
      effective_discount: cappedSingleProductDiscount,
      target_product_name: targetCartItem.name,
    });

    alert(
      `Voucher ${data.code} berhasil diterapkan untuk 1 unit "${
        targetCartItem.name
      }" (-Rp ${cappedSingleProductDiscount.toLocaleString('id-ID')})!`
    );
  };

  const subtotal = cartItems.reduce(
    (sum, item) => sum + Number(item.price) * Number(item.quantity),
    0
  );
  const discountAmount = appliedVoucher
    ? Number(appliedVoucher.effective_discount ?? appliedVoucher.discount_amount ?? 0)
    : 0;
  const totalAmount = Math.max(0, subtotal + shippingCost - discountAmount);

  const deductVariantStocksInSupabase = async (items, initialStockMap = {}) => {
    const groupedByProduct = items.reduce((acc, item) => {
      if (!item?.id) return acc;
      if (!acc[item.id]) acc[item.id] = [];
      acc[item.id].push(item);
      return acc;
    }, {});

    const productIds = Object.keys(groupedByProduct);
    if (productIds.length === 0) return;

    const { data: dbProducts, error: fetchError } = await supabase
      .from('products')
      .select('id, stock, size_stocks, color_stocks')
      .in('id', productIds);

    if (fetchError || !dbProducts) {
      console.error('Gagal mengambil data stok produk:', fetchError?.message);
      return;
    }

    for (const dbProd of dbProducts) {
      const orderedVariants = groupedByProduct[dbProd.id] || [];
      const currentSizes = Array.isArray(dbProd.size_stocks)
        ? dbProd.size_stocks.map((s) => ({ ...s, stock: Number(s.stock || 0) }))
        : [];
      const currentColors = Array.isArray(dbProd.color_stocks)
        ? dbProd.color_stocks.map((c) => ({ ...c, stock: Number(c.stock || 0) }))
        : [];

      let totalOrderedQty = 0;

      for (const ordered of orderedVariants) {
        const qty = Math.max(1, Number(ordered.quantity || 1));
        totalOrderedQty += qty;

        if (ordered.selected_size && currentSizes.length > 0) {
          const targetSize = String(ordered.selected_size).trim().toLowerCase();
          const sizeIdx = currentSizes.findIndex(
            (s) => String(s.size || '').trim().toLowerCase() === targetSize
          );
          if (sizeIdx > -1) {
            currentSizes[sizeIdx].stock = Math.max(0, currentSizes[sizeIdx].stock - qty);
          }
        }

        if (ordered.selected_color && currentColors.length > 0) {
          const targetColor = String(ordered.selected_color).trim().toLowerCase();
          const colorIdx = currentColors.findIndex(
            (c) => String(c.name || '').trim().toLowerCase() === targetColor
          );
          if (colorIdx > -1) {
            currentColors[colorIdx].stock = Math.max(0, currentColors[colorIdx].stock - qty);
          }
        }
      }

      const hasVariants = currentSizes.length > 0 || currentColors.length > 0;
      const beforeCheckoutStock =
        initialStockMap[dbProd.id] !== undefined
          ? Number(initialStockMap[dbProd.id])
          : Number(dbProd.stock || 0);
      const currentDbStock = Number(dbProd.stock || 0);

      const fallbackPlainStock =
        currentDbStock < beforeCheckoutStock
          ? Math.max(0, currentDbStock)
          : Math.max(0, beforeCheckoutStock - totalOrderedQty);

      const nextTotalStock = hasVariants
        ? computeSyncedTotalStock(currentSizes, currentColors, fallbackPlainStock)
        : fallbackPlainStock;

      const { error: updateError } = await supabase
        .from('products')
        .update({
          size_stocks: currentSizes,
          color_stocks: currentColors,
          stock: nextTotalStock,
        })
        .eq('id', dbProd.id);

      if (updateError) {
        console.error(`Gagal memperbarui stok produk ${dbProd.id}:`, updateError.message);
      }
    }
  };

  const submitOrder = async (skipVoucher = false) => {
    setLoading(true);
    try {
      await supabase.from('profiles').upsert(
        {
          id: user.id,
          email: customerEmail || user.email || '',
          full_name:
            customerName ||
            user.user_metadata?.full_name ||
            user.email?.split('@')[0] ||
            'Customer',
          role: 'customer',
        },
        { onConflict: 'id', ignoreDuplicates: true }
      );

      const uniqueIds = [...new Set(cartItems.map((it) => it.id).filter(Boolean))];
      const initialStockMap = {};
      if (uniqueIds.length > 0) {
        const { data: preStocks } = await supabase
          .from('products')
          .select('id, stock')
          .in('id', uniqueIds);
        (preStocks || []).forEach((row) => {
          initialStockMap[row.id] = Number(row.stock || 0);
        });
      }

      const activeVoucher = skipVoucher ? null : appliedVoucher;
      const effectiveDiscount = activeVoucher
        ? Number(activeVoucher.effective_discount ?? activeVoucher.discount_amount ?? 0)
        : 0;
      const finalTotal = Math.max(0, subtotal + shippingCost - effectiveDiscount);

      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          customerName,
          customerEmail,
          items: cartItems,
          totalAmount: finalTotal,
          shippingCourier,
          shippingCost,
          shippingAddress,
          shippingLat,
          shippingLng,
          paymentMethod,
          voucherCode: activeVoucher ? activeVoucher.code : null,
          discountAmount: effectiveDiscount,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const errMsg = data?.error || 'Gagal memproses checkout';
        const isVoucherError =
          !skipVoucher &&
          Boolean(activeVoucher) &&
          errMsg.toLowerCase().includes('voucher');

        if (isVoucherError) {
          handleRemoveVoucher();
          setLoading(false);
          const normalTotal = Math.max(0, subtotal + shippingCost);
          const lanjutTanpaVoucher = confirm(
            `${errMsg}\n\nVoucher telah dilepas otomatis. Lanjut checkout produk yang sama tanpa voucher (Rp ${normalTotal.toLocaleString('id-ID')})?`
          );
          if (lanjutTanpaVoucher) {
            await submitOrder(true);
          }
          return;
        }

        throw new Error(errMsg);
      }

      await deductVariantStocksInSupabase(cartItems, initialStockMap);

      localStorage.removeItem('cart');
      localStorage.removeItem('tokokita_cart');
      localStorage.removeItem('selected_voucher_code');
      window.dispatchEvent(new Event('cart-updated'));

      if (data.paymentUrl) {
        window.location.href = data.paymentUrl;
      } else {
        router.push('/orders');
      }
    } catch (err) {
      setLoading(false);
      alert('Terjadi kesalahan: ' + err.message);
    }
  };

  const handleCheckoutSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      alert('Silakan login terlebih dahulu untuk melanjutkan checkout.');
      router.push('/login');
      return;
    }
    if (cartItems.length === 0) {
      alert('Keranjang belanja Anda masih kosong.');
      return;
    }

    await submitOrder(false);
  };

  return (
    <main className="min-h-screen bg-transparent py-6 px-6 sm:px-20 lg:px-32 pb-20">
      <div className="max-w-3xl mx-auto">
        <Link
          href="/cart"
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white hover:bg-neutral-950 hover:text-white text-neutral-800 border border-stone-300 text-xs font-bold tracking-wider uppercase shadow-sm transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Keranjang
        </Link>

        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-950 mt-5 mb-6">
          Checkout Pesanan
        </h1>

        <form
          onSubmit={handleCheckoutSubmit}
          className="bg-white/95 backdrop-blur-md rounded-3xl p-6 sm:p-8 shadow-xl border border-stone-200/90 space-y-6"
        >
          {cartItems.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-neutral-900 flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-blue-600" /> Ringkasan Produk Dipesan (
                {cartItems.reduce((sum, item) => sum + Number(item.quantity || 1), 0)} Item)
              </h2>

              <div className="bg-stone-50/90 border border-stone-200/80 rounded-2xl p-3.5 divide-y divide-stone-200/80">
                {cartItems.map((item, idx) => (
                  <div
                    key={`${item.id}-${item.selected_size || ''}-${item.selected_color || ''}-${idx}`}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-14 rounded-xl bg-[#EAE8E4]/75 border border-stone-200/80 p-1.5 flex items-center justify-center shrink-0">
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="w-full h-full object-contain"
                        />
                      </div>

                      <div className="min-w-0 space-y-1">
                        <p className="text-xs sm:text-sm font-bold text-neutral-950 truncate">
                          {item.name}
                        </p>

                        {(item.selected_color || item.selected_size) && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {item.selected_color && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-white border border-stone-300/80 text-neutral-800 px-2 py-0.5 rounded-full">
                                <span
                                  className="w-2 h-2 rounded-full border border-stone-400/80 shrink-0"
                                  style={{
                                    backgroundColor: item.selected_color_hex || '#171717',
                                  }}
                                />
                                Warna: {item.selected_color}
                              </span>
                            )}
                            {item.selected_size && (
                              <span className="inline-flex items-center text-[10px] font-semibold bg-white border border-stone-300/80 text-neutral-800 px-2 py-0.5 rounded-full">
                                Ukuran: {item.selected_size}
                              </span>
                            )}
                          </div>
                        )}

                        <p className="text-[11px] text-stone-600 font-medium">
                          {item.quantity} × Rp {Number(item.price).toLocaleString('id-ID')}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm font-extrabold text-neutral-950 shrink-0">
                      Rp {(Number(item.price) * Number(item.quantity)).toLocaleString('id-ID')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-4 pt-3 border-t border-stone-200/80">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-neutral-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-600" /> Titik Pin Peta &amp; Alamat Penerima
            </h2>

            <CheckoutPinMap
              lat={shippingLat}
              lng={shippingLng}
              onLocationSelect={({ lat, lng, addressText }) => {
                setShippingLat(lat);
                setShippingLng(lng);
                if (addressText) setShippingAddress(addressText);
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-neutral-900 focus:outline-none focus:border-neutral-950"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Email Notifikasi Resi
                </label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-neutral-900 focus:outline-none focus:border-neutral-950"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Detail Alamat Pengiriman
              </label>
              <textarea
                rows={2}
                required
                placeholder="Nama jalan, nomor rumah, patokan, kecamatan, kota..."
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-neutral-900 focus:outline-none focus:border-neutral-950"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-stone-200/80">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-900 flex items-center gap-1.5 mb-2">
                <Truck className="w-4 h-4 text-blue-600" /> Kurir Pengiriman
              </label>
              <select
                value={shippingCourier}
                onChange={(e) => setShippingCourier(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-neutral-900 bg-white focus:outline-none focus:border-neutral-950"
              >
                <option value="JNE Reguler">JNE Reguler (Rp 12.000)</option>
                <option value="J&T Express">J&amp;T Express (Rp 13.000)</option>
                <option value="SiCepat">SiCepat Reguler (Rp 14.000)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-900 flex items-center gap-1.5 mb-2">
                <CreditCard className="w-4 h-4 text-blue-600" /> Metode Pembayaran
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-neutral-900 bg-white focus:outline-none focus:border-neutral-950"
              >
                <option value="Mayar Sandbox (QRIS / VA / E-Wallet)">
                  Mayar Payment Gateway (QRIS / VA / E-Wallet)
                </option>
                <option value="COD">COD (Bayar di Tempat)</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-stone-200/80">
            <label className="text-xs font-bold uppercase tracking-wider text-neutral-900 flex items-center gap-1.5 mb-2">
              <Ticket className="w-4 h-4 text-purple-600" /> Kode Voucher Promo (1x/Akun • 1 Produk)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Masukkan kode voucher..."
                value={voucherCode}
                onChange={(e) => {
                  const val = e.target.value;
                  setVoucherCode(val);
                  if (
                    appliedVoucher &&
                    val.trim().toUpperCase() !== String(appliedVoucher.code || '').toUpperCase()
                  ) {
                    setAppliedVoucher(null);
                    try {
                      localStorage.removeItem('selected_voucher_code');
                    } catch {}
                  }
                  if (val.trim() === '') {
                    try {
                      localStorage.removeItem('selected_voucher_code');
                    } catch {}
                  }
                }}
                className="flex-1 rounded-xl border border-stone-300 px-3.5 py-2 text-sm uppercase text-neutral-900 focus:outline-none focus:border-neutral-950"
              />
              {appliedVoucher ? (
                <button
                  type="button"
                  onClick={handleRemoveVoucher}
                  className="px-5 py-2 rounded-full bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-bold uppercase tracking-wider transition inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" /> Batal
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleApplyVoucher}
                  className="px-5 py-2 rounded-full bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider transition cursor-pointer"
                >
                  Pakai
                </button>
              )}
            </div>
            {appliedVoucher && (
              <p className="text-[11px] text-emerald-700 font-semibold mt-1.5">
                Voucher <strong>{appliedVoucher.code}</strong> aktif. Hapus isi kolom atau klik{' '}
                <strong>Batal</strong> jika tidak jadi memakai voucher.
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-stone-200/80 space-y-2 text-sm">
            <div className="flex justify-between text-neutral-600">
              <span>
                Subtotal ({cartItems.reduce((a, b) => a + Number(b.quantity), 0)} item)
              </span>
              <span className="font-semibold text-neutral-900">
                Rp {subtotal.toLocaleString('id-ID')}
              </span>
            </div>
            <div className="flex justify-between text-neutral-600">
              <span>Ongkos Kirim ({shippingCourier})</span>
              <span className="font-semibold text-neutral-900">
                Rp {shippingCost.toLocaleString('id-ID')}
              </span>
            </div>
            {appliedVoucher && (
              <div className="flex justify-between items-center gap-2 text-emerald-700 font-semibold">
                <div className="flex items-center gap-2 flex-wrap">
                  <span>
                    Diskon Voucher ({appliedVoucher.code} — 1 unit{' '}
                    {appliedVoucher.target_product_name})
                  </span>
                  <button
                    type="button"
                    onClick={handleRemoveVoucher}
                    className="text-[11px] font-bold text-red-600 hover:text-red-700 underline cursor-pointer"
                  >
                    Hapus
                  </button>
                </div>
                <span className="shrink-0">-Rp {discountAmount.toLocaleString('id-ID')}</span>
              </div>
            )}
            <div className="flex justify-between items-center pt-3 border-t border-stone-200/80">
              <span className="font-bold text-neutral-900">Total Pembayaran</span>
              <span className="text-xl sm:text-2xl font-extrabold text-blue-600">
                Rp {totalAmount.toLocaleString('id-ID')}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || cartItems.length === 0}
            className="w-full py-3.5 px-6 rounded-full bg-neutral-950 hover:bg-blue-600 disabled:bg-stone-400 text-white text-xs sm:text-sm font-bold tracking-wider uppercase shadow-md transition flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" />
            {loading ? 'Memproses Pesanan...' : 'Buat Pesanan & Lanjut Bayar'}
          </button>
        </form>
      </div>
    </main>
  );
}