'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import TrackingRouteMap from '@/components/TrackingRouteMap';
import OrderTrackingTimeline from '@/components/OrderTrackingTimeline';
import {
  Truck,
  CheckCircle2,
  Clock,
  Star,
  RotateCcw,
  Copy,
  ExternalLink,
  X,
  PackageCheck,
  ArrowLeft,
  Zap,
  UserCheck,
} from 'lucide-react';

const ID_MONTH_MAP = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  mei: 4,
  jun: 5,
  jul: 6,
  agu: 7,
  ags: 7,
  sep: 8,
  okt: 9,
  nov: 10,
  des: 11,
};

const formatWaktuWIB = (dateInput) => {
  if (!dateInput) return '-';

  let parsedDate;
  if (dateInput instanceof Date) {
    parsedDate = dateInput;
  } else {
    const rawStr = String(dateInput).trim();
    const hasTimezone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(rawStr);
    const isoUtcString = hasTimezone
      ? rawStr
      : rawStr.replace(' ', 'T') + 'Z';
    parsedDate = new Date(isoUtcString);
  }

  if (Number.isNaN(parsedDate.getTime())) return String(dateInput);

  const tanggal = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsedDate);

  const jam = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
    .format(parsedDate)
    .replace(/:/g, '.');

  return `${tanggal}, ${jam} WIB`;
};

const formatStepTimeWIB = (rawTime) => {
  if (!rawTime) return '-';
  const str = String(rawTime).trim();

  if (/\bWIB$/i.test(str)) return str;

  const hasEstimasiPrefix = /^Estimasi\s+/i.test(str);
  const cleanStr = str.replace(/^Estimasi\s+/i, '').trim();

  const idMatch = cleanStr.match(
    /^(\d{1,2})\s+([A-Za-z]{3,4})\s+(\d{4}),?\s+(\d{1,2})[.:](\d{2})(?:[.:](\d{2}))?$/
  );
  if (idMatch) {
    const [, dayStr, monthStr, yearStr, hourStr, minStr, secStr = '00'] = idMatch;
    const monthIdx = ID_MONTH_MAP[monthStr.toLowerCase()];
    if (monthIdx !== undefined) {
      const utcDate = new Date(
        Date.UTC(
          Number(yearStr),
          monthIdx,
          Number(dayStr),
          Number(hourStr),
          Number(minStr),
          Number(secStr)
        )
      );
      const formatted = formatWaktuWIB(utcDate);
      return hasEstimasiPrefix ? `Estimasi ${formatted}` : formatted;
    }
  }

  const formatted = formatWaktuWIB(cleanStr);
  return hasEstimasiPrefix ? `Estimasi ${formatted}` : formatted;
};

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [simulatingKey, setSimulatingKey] = useState(null);

  const [trackingModal, setTrackingModal] = useState(null);
  const [activeTrackOrderId, setActiveTrackOrderId] = useState(null);
  const [loadingTrack, setLoadingTrack] = useState(false);

  const [reviewTarget, setReviewTarget] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const [returnTarget, setReturnTarget] = useState(null);
  const [returnReason, setReturnReason] = useState('');

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    const activeOrders = orders.filter(
      (o) =>
        o.approval_status !== 'pending_approval' &&
        (o.payment_status === 'paid' || o.payment_status === 'cod') &&
        !['Selesai', 'Terkirim', 'Dibatalkan', 'Retur', 'Retur Disetujui'].includes(
          o.order_status
        )
    );

    if (activeOrders.length === 0) return;

    const interval = setInterval(async () => {
      for (const ord of activeOrders) {
        try {
          const res = await fetch('/api/track-resi', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId: ord.id }),
          });
          const data = await res.json();
          if (activeTrackOrderId === ord.id && !data.error) {
            setTrackingModal(data);
          }
        } catch {}
      }
      fetchOrders(false);
    }, 5000);

    return () => clearInterval(interval);
  }, [orders, activeTrackOrderId]);

  const fetchOrders = async (syncActiveOnLoad = true) => {
    const { data: sessionData } = await supabase.auth.getSession();
    let currentUser = sessionData?.session?.user || null;

    if (!currentUser) {
      const { data: userData } = await supabase.auth.getUser();
      currentUser = userData?.user || null;
    }

    if (!currentUser) {
      setLoading(false);
      return;
    }
    setUser(currentUser);

    const { data } = await supabase
      .from('orders')
      .select(
        '*, order_items(id, product_id, quantity, price, variant_label, products(name, image_url))'
      )
      .eq('user_id', currentUser.id)
      .order('created_at', { ascending: false });

    const orderList = data || [];

    const ordersToSync = syncActiveOnLoad
      ? orderList.filter(
          (o) =>
            o.approval_status !== 'pending_approval' &&
            (o.payment_status === 'paid' || o.payment_status === 'cod') &&
            !['Selesai', 'Terkirim', 'Dibatalkan', 'Retur', 'Retur Disetujui'].includes(
              o.order_status
            )
        )
      : [];

    if (ordersToSync.length > 0) {
      for (const ord of ordersToSync) {
        await fetch('/api/track-resi', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId: ord.id }),
        }).catch(() => {});
      }

      const { data: refreshedOrders } = await supabase
        .from('orders')
        .select(
          '*, order_items(id, product_id, quantity, price, variant_label, products(name, image_url))'
        )
        .eq('user_id', currentUser.id)
        .order('created_at', { ascending: false });

      setOrders(refreshedOrders || orderList);
    } else {
      setOrders(orderList);
    }

    setLoading(false);
  };

  const handleSimulatePayment = async (orderId, mode = 'auto') => {
    setSimulatingKey(`${orderId}:${mode}`);
    try {
      const res = await fetch('/api/simulate-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, mode }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return alert(data.error || 'Simulasi pembayaran gagal.');
      }

      if (mode === 'manual') {
        alert(
          'Simulasi bayar manual berhasil dikirim! Pesanan masuk antrean verifikasi & penerbitan resi manual oleh Admin.'
        );
      } else {
        alert(
          'Simulasi bayar otomatis berhasil! Nomor resi langsung terbit dan simulasi kurir berjalan bertahap setiap 15 detik.'
        );
      }
      await fetchOrders();
    } catch (err) {
      alert(`Terjadi kesalahan: ${err.message}`);
    } finally {
      setSimulatingKey(null);
    }
  };

  const handleOpenTracking = async (orderId) => {
    setLoadingTrack(true);
    setActiveTrackOrderId(orderId);
    try {
      const res = await fetch('/api/track-resi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId }),
      });
      const data = await res.json();
      if (data.error) return alert(data.error);
      setTrackingModal(data);
      fetchOrders(false);
    } finally {
      setLoadingTrack(false);
    }
  };

  const handleConfirmDelivered = async (orderId) => {
    if (!confirm('Konfirmasi bahwa paket sudah Anda terima dengan baik?')) return;
    await supabase
      .from('orders')
      .update({ order_status: 'Selesai', last_notified_stage: 5 })
      .eq('id', orderId);
    fetchOrders(false);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewTarget || !user) return;

    const reviewerName =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split('@')[0] ||
      'Pembeli';

    const { error } = await supabase.from('reviews').insert([
      {
        product_id: reviewTarget.productId,
        user_name: reviewerName,
        rating: Number(rating),
        comment,
      },
    ]);

    if (error) return alert(`Gagal mengirim ulasan: ${error.message}`);
    alert('Terima kasih! Ulasan & rating Anda telah ditampilkan di halaman produk.');
    setReviewTarget(null);
    setComment('');
    setRating(5);
  };

  const handleSubmitReturn = async (e) => {
    e.preventDefault();
    if (!returnTarget) return;

    const { error } = await supabase
      .from('orders')
      .update({ order_status: 'Retur', return_reason: returnReason })
      .eq('id', returnTarget);

    if (error) return alert(`Gagal mengajukan retur: ${error.message}`);
    alert('Pengajuan retur terkirim dan sedang ditinjau oleh admin.');
    setReturnTarget(null);
    setReturnReason('');
    fetchOrders(false);
  };

  return (
    <div className="min-h-screen bg-transparent py-6 px-6 sm:px-20 lg:px-32 pb-20">
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white hover:bg-neutral-950 hover:text-white text-neutral-800 border border-stone-300 text-xs font-bold tracking-wider uppercase shadow-sm transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Showroom
          </Link>

          <div className="mt-5">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-950">
              Riwayat &amp; Pelacakan Pesanan
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 mt-1">
              Progres pengiriman &amp; notifikasi email dikirim bertahap setiap 15 detik (untuk mode otomatis)
            </p>
          </div>
        </div>

        {loading ? (
          <p className="text-center text-xs font-bold uppercase tracking-widest text-stone-600 py-12">
            Memuat data pesanan...
          </p>
        ) : !user ? (
          <div className="bg-white/95 backdrop-blur-md p-8 rounded-3xl shadow-xl border border-stone-200/90 text-center space-y-4">
            <p className="text-neutral-800 text-sm font-medium">
              Silakan login untuk melihat riwayat pesanan Anda.
            </p>
            <Link
              href="/login"
              className="inline-block bg-neutral-950 hover:bg-blue-600 text-white px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider transition"
            >
              Login Sekarang
            </Link>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white/95 backdrop-blur-md p-8 rounded-3xl shadow-xl border border-stone-200/90 text-center space-y-4">
            <p className="text-neutral-800 text-sm font-medium">
              Anda belum memiliki transaksi pesanan.
            </p>
            <Link
              href="/"
              className="inline-block bg-neutral-950 hover:bg-blue-600 text-white px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider transition"
            >
              Mulai Belanja di Showroom
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {orders.map((order) => {
              const isPendingApproval = order.approval_status === 'pending_approval';
              const isSimulatingThisOrder = simulatingKey?.startsWith(`${order.id}:`);

              return (
                <div
                  key={order.id}
                  className="bg-white/95 backdrop-blur-md p-6 sm:p-7 rounded-3xl shadow-xl border border-stone-200/90 space-y-4"
                >
                  {/* Baris Atas Kartu */}
                  <div className="flex flex-wrap justify-between items-start gap-2 border-b border-stone-200/80 pb-3.5">
                    <div>
                      <p className="text-xs font-mono font-bold tracking-wider text-neutral-800 uppercase">
                        ID PESANAN: #{order.id.slice(0, 8).toUpperCase()}
                      </p>
                      <p className="text-xs text-stone-500 mt-0.5">
                        {formatWaktuWIB(order.created_at)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                          isPendingApproval
                            ? 'bg-amber-50 text-amber-800 border border-amber-200/80'
                            : order.payment_status === 'paid'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                            : order.payment_status === 'cod'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200/70'
                            : 'bg-stone-100 text-stone-700'
                        }`}
                      >
                        {isPendingApproval
                          ? 'Bayar: MENUNGGU ACC ADMIN'
                          : `Bayar: ${order.payment_status.toUpperCase()} (${order.payment_method})`}
                      </span>
                      <span
                        className={`px-3 py-1 rounded-full text-[11px] font-bold border ${
                          isPendingApproval
                            ? 'bg-amber-50 text-amber-800 border-amber-200/80'
                            : order.order_status === 'Retur'
                            ? 'bg-red-50 text-red-700 border-red-200/80'
                            : order.order_status === 'Retur Disetujui'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                            : 'bg-blue-50 text-blue-700 border-blue-200/70'
                        }`}
                      >
                        {order.order_status}
                      </span>
                    </div>
                  </div>

                  {/* Daftar Item */}
                  {order.order_items?.length > 0 && (
                    <div className="space-y-2.5">
                      {order.order_items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 text-sm"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-14 rounded-xl bg-[#EAE8E4]/70 border border-stone-200/80 p-1.5 flex items-center justify-center shrink-0">
                              <img
                                src={item.products?.image_url}
                                alt={item.products?.name}
                                className="w-full h-full object-contain"
                              />
                            </div>
                            <div className="space-y-1">
                              <p className="font-bold text-neutral-900 text-xs sm:text-sm">
                                {item.products?.name}
                              </p>
                              {item.variant_label && (
                                <span className="inline-block text-[10px] font-bold bg-stone-100 border border-stone-300/80 text-neutral-800 px-2.5 py-0.5 rounded-full">
                                  Varian: {item.variant_label}
                                </span>
                              )}
                              <p className="text-xs text-stone-500">
                                {item.quantity} x Rp {Number(item.price).toLocaleString('id-ID')}
                              </p>
                            </div>
                          </div>

                          {order.order_status === 'Selesai' && (
                            <button
                              onClick={() =>
                                setReviewTarget({
                                  productId: item.product_id,
                                  productName: item.products?.name,
                                })
                              }
                              className="bg-amber-50 text-amber-700 border border-amber-200 px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 hover:bg-amber-100 transition"
                            >
                              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" /> Beri Ulasan
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Info Status Pengajuan Retur */}
                  {order.return_reason && (
                    <div className="bg-red-50/80 border border-red-200/80 rounded-2xl p-3.5 text-xs space-y-1">
                      <p className="font-bold text-red-800">
                        Status Retur:{' '}
                        {order.order_status === 'Retur Disetujui'
                          ? 'Disetujui Admin (Silakan hubungi CS untuk proses pengembalian)'
                          : 'Sedang Ditinjau Admin'}
                      </p>
                      <p className="text-red-700">Alasan: {order.return_reason}</p>
                    </div>
                  )}

                  {/* Kotak Rincian Logistik & Resi */}
                  <div className="bg-[#EAE8E4]/55 rounded-2xl p-4 border border-stone-200/70 space-y-1.5 text-xs">
                    <p className="text-neutral-800 font-medium">
                      <span className="font-bold">Kurir:</span> {order.shipping_courier} •{' '}
                      <span className="font-bold">No. Resi:</span>{' '}
                      <span className="font-mono font-extrabold text-blue-700">
                        {order.tracking_number || 'Menunggu persetujuan & resi Admin'}
                      </span>
                    </p>
                    <p className="text-stone-600 leading-relaxed">
                      Alamat: {order.shipping_address}
                    </p>
                  </div>

                  {/* Baris Bawah Kartu (Total & Pilihan Simulasi Bayar Otomatis vs Manual ACC Admin) */}
                  <div className="flex flex-wrap justify-between items-center gap-3 pt-1">
                    <div>
                      <p className="text-[11px] text-stone-500 font-medium">Total Pembayaran</p>
                      <p className="text-lg sm:text-xl font-extrabold text-neutral-950">
                        Rp {Number(order.total_amount).toLocaleString('id-ID')}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {order.payment_status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleSimulatePayment(order.id, 'auto')}
                            disabled={Boolean(isSimulatingThisOrder)}
                            className="bg-blue-600 hover:bg-blue-700 disabled:bg-stone-400 text-white px-4 py-2.5 rounded-full text-xs font-bold tracking-wider uppercase flex items-center gap-1.5 shadow-sm transition cursor-pointer"
                          >
                            <Zap className="w-3.5 h-3.5" />
                            {simulatingKey === `${order.id}:auto`
                              ? 'Memproses...'
                              : 'Bayar Otomatis'}
                          </button>

                          <button
                            onClick={() => handleSimulatePayment(order.id, 'manual')}
                            disabled={Boolean(isSimulatingThisOrder)}
                            className="bg-amber-500 hover:bg-amber-600 disabled:bg-stone-400 text-white px-4 py-2.5 rounded-full text-xs font-bold tracking-wider uppercase flex items-center gap-1.5 shadow-sm transition cursor-pointer"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            {simulatingKey === `${order.id}:manual`
                              ? 'Mengirim...'
                              : 'Bayar Manual (ACC Admin)'}
                          </button>
                        </>
                      )}

                      {!isPendingApproval && order.tracking_number && (
                        <button
                          onClick={() => handleOpenTracking(order.id)}
                          disabled={loadingTrack}
                          className="bg-neutral-950 hover:bg-blue-600 text-white text-xs font-bold tracking-wider uppercase px-5 py-2.5 rounded-full shadow-sm transition inline-flex items-center gap-1.5"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          {loadingTrack ? 'Memuat...' : 'Lacak Paket'}
                        </button>
                      )}

                      {!isPendingApproval &&
                        ['Dikirim', 'Diproses'].includes(order.order_status) &&
                        order.tracking_number && (
                          <button
                            onClick={() => handleConfirmDelivered(order.id)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold tracking-wider uppercase px-4 py-2.5 rounded-full shadow-sm transition inline-flex items-center gap-1.5"
                          >
                            <PackageCheck className="w-3.5 h-3.5" /> Diterima
                          </button>
                        )}

                      {(order.order_status === 'Selesai' ||
                        order.order_status === 'Terkirim') && (
                        <button
                          onClick={() => setReturnTarget(order.id)}
                          className="bg-white hover:bg-red-50 text-red-600 border border-red-200 text-xs font-bold tracking-wider uppercase px-4 py-2.5 rounded-full transition inline-flex items-center gap-1.5"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Ajukan Retur
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Linimasa Pelacakan Otomatis & Persetujuan Manual Admin */}
                  <OrderTrackingTimeline order={order} />
                </div>
              );
            })}
          </div>
        )}

        {/* MODAL TIMELINE LACAK PAKET */}
        {trackingModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-stone-200">
              <div className="flex justify-between items-center border-b border-stone-200 pb-3">
                <div>
                  <h3 className="font-extrabold text-neutral-950">Pelacakan Pengiriman Paket</h3>
                  <p className="text-xs text-stone-500">
                    Kurir: <strong>{trackingModal.courier}</strong> (
                    {trackingModal.fulfillmentMode === 'manual'
                      ? 'Kontrol Manual Hub Admin'
                      : 'Update otomatis tiap 15 detik'}
                    )
                  </p>
                </div>
                <button
                  onClick={() => {
                    setTrackingModal(null);
                    setActiveTrackOrderId(null);
                  }}
                  className="p-1.5 rounded-full hover:bg-stone-100"
                >
                  <X className="w-5 h-5 text-stone-500" />
                </button>
              </div>

              <div className="bg-[#EAE8E4]/65 p-3.5 rounded-2xl flex items-center justify-between text-xs border border-stone-200">
                <div>
                  <p className="text-stone-500">Nomor Resi Ekspedisi</p>
                  <p className="font-mono font-extrabold text-blue-700 text-sm">
                    {trackingModal.trackingNumber}
                  </p>
                </div>
                <div className="flex gap-2">
                  {trackingModal.trackingNumber !== '-' && (
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(trackingModal.trackingNumber);
                        alert('Nomor resi disalin!');
                      }}
                      className="bg-white border border-stone-300 px-3 py-1.5 rounded-full font-bold flex items-center gap-1 text-neutral-800 hover:bg-stone-50"
                    >
                      <Copy className="w-3.5 h-3.5" /> Salin
                    </button>
                  )}
                  <a
                    href={trackingModal.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-neutral-950 text-white px-3 py-1.5 rounded-full font-bold flex items-center gap-1 hover:bg-blue-600"
                  >
                    Web Kurir <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {trackingModal.mapData && (
                <TrackingRouteMap
                  origin={trackingModal.mapData.origin}
                  current={trackingModal.mapData.current}
                  destination={trackingModal.mapData.destination}
                  courier={trackingModal.courier}
                />
              )}

              <div className="space-y-4 pl-2 pt-1 max-h-72 overflow-y-auto">
                {trackingModal.history.map((step, idx) => (
                  <div key={idx} className="flex gap-3 relative">
                    <div className="flex flex-col items-center">
                      {step.done ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 bg-white" />
                      ) : (
                        <Clock className="w-5 h-5 text-stone-300 shrink-0 bg-white" />
                      )}
                      {idx < trackingModal.history.length - 1 && (
                        <div
                          className={`w-0.5 flex-1 my-1 ${
                            step.done ? 'bg-emerald-500' : 'bg-stone-200'
                          }`}
                        />
                      )}
                    </div>
                    <div className="pb-2">
                      <p
                        className={`text-sm font-bold ${
                          step.done ? 'text-neutral-900' : 'text-stone-400'
                        }`}
                      >
                        {step.title}
                      </p>
                      <p className="text-xs text-stone-500">{step.location}</p>
                      <p className="text-[11px] text-stone-400 mt-0.5">
                        {formatStepTimeWIB(step.time)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* MODAL ULASAN & RATING */}
        {reviewTarget && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <form
              onSubmit={handleSubmitReview}
              className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-stone-200"
            >
              <div className="flex justify-between items-center border-b border-stone-200 pb-2.5">
                <h3 className="font-extrabold text-neutral-950">
                  Ulas Produk: {reviewTarget.productName}
                </h3>
                <button type="button" onClick={() => setReviewTarget(null)}>
                  <X className="w-5 h-5 text-stone-500" />
                </button>
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-800 mb-1">
                  Rating Bintang
                </label>
                <select
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  style={{ color: '#0a0a0a', backgroundColor: '#ffffff' }}
                  className="w-full border border-stone-300 bg-white text-neutral-950 font-semibold p-2.5 rounded-xl text-sm focus:outline-none focus:border-neutral-950"
                >
                  <option value={5} style={{ color: '#0a0a0a', backgroundColor: '#ffffff' }}>
                    ⭐⭐⭐⭐⭐ (5 - Sangat Puas)
                  </option>
                  <option value={4} style={{ color: '#0a0a0a', backgroundColor: '#ffffff' }}>
                    ⭐⭐⭐⭐ (4 - Puas)
                  </option>
                  <option value={3} style={{ color: '#0a0a0a', backgroundColor: '#ffffff' }}>
                    ⭐⭐⭐ (3 - Cukup)
                  </option>
                  <option value={2} style={{ color: '#0a0a0a', backgroundColor: '#ffffff' }}>
                    ⭐⭐ (2 - Kurang)
                  </option>
                  <option value={1} style={{ color: '#0a0a0a', backgroundColor: '#ffffff' }}>
                    ⭐ (1 - Kecewa)
                  </option>
                </select>
              </div>
              <textarea
                required
                rows={3}
                placeholder="Tulis pengalaman Anda menggunakan produk ini..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                style={{ color: '#0a0a0a', backgroundColor: '#ffffff' }}
                className="w-full border border-stone-300 bg-white text-neutral-950 font-medium placeholder:text-stone-500 p-3 rounded-xl text-sm focus:outline-none focus:border-neutral-950"
              />
              <button className="w-full bg-neutral-950 hover:bg-blue-600 text-white py-3 rounded-full text-xs font-bold uppercase tracking-wider transition">
                Kirim Ulasan
              </button>
            </form>
          </div>
        )}

        {/* MODAL AJUKAN RETUR */}
        {returnTarget && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <form
              onSubmit={handleSubmitReturn}
              className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-stone-200"
            >
              <div className="flex justify-between items-center border-b border-stone-200 pb-2.5">
                <h3 className="font-extrabold text-neutral-950">Ajukan Pengembalian (Retur)</h3>
                <button type="button" onClick={() => setReturnTarget(null)}>
                  <X className="w-5 h-5 text-stone-500" />
                </button>
              </div>
              <textarea
                required
                rows={3}
                placeholder="Jelaskan alasan retur (misal: ukuran tidak sesuai / barang rusak saat pengiriman)..."
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                style={{ color: '#0a0a0a', backgroundColor: '#ffffff' }}
                className="w-full border border-stone-300 bg-white text-neutral-950 font-medium placeholder:text-stone-500 p-3 rounded-xl text-sm focus:outline-none focus:border-neutral-950"
              />
              <button className="w-full bg-red-600 hover:bg-red-700 text-white py-3 rounded-full text-xs font-bold uppercase tracking-wider transition">
                Kirim Pengajuan Retur
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}