'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Truck,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Bot,
  UserCheck,
  Clock,
  Sliders,
} from 'lucide-react';

export default function OrdersTrackingTab({ onReload }) {
  const [orders, setOrders] = useState([]);
  const [fulfillmentSetting, setFulfillmentSetting] = useState('hybrid');
  const [savingSetting, setSavingSetting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyOrderId, setBusyOrderId] = useState('');
  const [customResiMap, setCustomResiMap] = useState({});
  const [manualStatusMap, setManualStatusMap] = useState({});

  const loadOrdersAndSetting = async () => {
    setLoading(true);
    const [ordersRes, settingRes] = await Promise.all([
      supabase
        .from('orders')
        .select('*, profiles(full_name, email)')
        .order('created_at', { ascending: false }),
      supabase
        .from('store_settings')
        .select('checkout_fulfillment_mode')
        .eq('id', 'default')
        .maybeSingle(),
    ]);

    const rows = ordersRes.data || [];
    setOrders(rows);

    const statusDrafts = {};
    const resiDrafts = {};
    rows.forEach((o) => {
      statusDrafts[o.id] = o.order_status || 'Diproses';
      resiDrafts[o.id] = o.tracking_number || '';
    });
    setManualStatusMap(statusDrafts);
    setCustomResiMap(resiDrafts);

    if (settingRes.data?.checkout_fulfillment_mode) {
      setFulfillmentSetting(settingRes.data.checkout_fulfillment_mode);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadOrdersAndSetting();
  }, []);

  const handleSaveStoreSetting = async (mode) => {
    setSavingSetting(true);
    setFulfillmentSetting(mode);
    const { error } = await supabase.from('store_settings').upsert(
      {
        id: 'default',
        checkout_fulfillment_mode: mode,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    setSavingSetting(false);
    if (error) alert('Gagal menyimpan pengaturan mode: ' + error.message);
  };

  const runTrackingAction = async (orderId, payload) => {
    setBusyOrderId(orderId);
    try {
      const res = await fetch('/api/orders/tracking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, ...payload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui resi');

      if (data.unchanged && data.message) {
        alert(data.message);
      }

      if (data.order) {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, ...data.order } : o)));
        setManualStatusMap((prev) => ({ ...prev, [orderId]: data.order.order_status }));
        setCustomResiMap((prev) => ({
          ...prev,
          [orderId]: data.order.tracking_number || '',
        }));
        if (onReload) onReload();
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyOrderId('');
    }
  };

  return (
    <div className="space-y-6">
      {/* SAKELAR PENGATURAN DUA MODE SIMULASI PASCA-CHECKOUT */}
      <div className="bg-[#FAF9F6] border border-stone-200/90 rounded-2xl p-5 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#9E211F]" />
            <h2 className="text-sm font-extrabold text-neutral-950">
              Pengaturan Mode Pemrosesan Pasca-Checkout
            </h2>
          </div>
          {savingSetting && (
            <span className="text-[11px] font-semibold text-stone-500">Menyimpan...</span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            {
              id: 'hybrid',
              title: 'Campuran Pintar (Hybrid)',
              desc: 'Pembayaran Online otomatis terbit resi; COD wajib persetujuan Admin.',
            },
            {
              id: 'auto',
              title: 'Simulasi Otomatis Penuh',
              desc: 'Semua checkout langsung diproses otomatis & nomor resi langsung aktif.',
            },
            {
              id: 'manual',
              title: 'Wajib Persetujuan Admin',
              desc: 'Semua pesanan masuk antrean verifikasi Admin sebelum resi diterbitkan.',
            },
          ].map((opt) => {
            const active = fulfillmentSetting === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSaveStoreSetting(opt.id)}
                className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
                  active
                    ? 'bg-neutral-950 text-white border-neutral-950 shadow-xs'
                    : 'bg-white text-neutral-900 border-stone-200 hover:border-stone-400'
                }`}
              >
                <p className="text-xs font-extrabold">{opt.title}</p>
                <p
                  className={`text-[11px] mt-1 leading-relaxed ${
                    active ? 'text-stone-300' : 'text-stone-500'
                  }`}
                >
                  {opt.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* DAFTAR PESANAN & KONTROL RESI */}
      {loading ? (
        <div className="p-6 text-xs font-semibold text-stone-500">
          Memuat daftar pesanan &amp; status resi...
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => {
            const isPendingApproval = ord.approval_status === 'pending_approval';
            const isAutoMode = ord.fulfillment_mode === 'auto';
            const isBusy = busyOrderId === ord.id;
            const history = Array.isArray(ord.tracking_history) ? ord.tracking_history : [];

            return (
              <div
                key={ord.id}
                className="bg-[#FAF9F6] border border-stone-200/90 rounded-2xl p-5 shadow-2xs space-y-4"
              >
                {/* Header Kartu Pesanan */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-neutral-950">
                        #{ord.id.slice(0, 8).toUpperCase()}
                      </span>

                      {isAutoMode ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                          <Bot className="w-3 h-3" /> Jalur Otomatis
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                          <UserCheck className="w-3 h-3" /> Jalur Persetujuan Admin
                        </span>
                      )}

                      {isPendingApproval && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-[#9E211F] text-white">
                          <Clock className="w-3 h-3" /> Butuh Persetujuan
                        </span>
                      )}
                    </div>

                    <p className="text-xs font-bold text-neutral-800 mt-1.5">
                      {ord.profiles?.full_name || 'Pelanggan'} •{' '}
                      <span className="font-normal text-stone-500">
                        {ord.profiles?.email || '-'}
                      </span>
                    </p>
                    <p className="text-[11px] text-stone-600 mt-0.5">
                      Kurir: <strong>{ord.shipping_courier}</strong> • Metode:{' '}
                      <strong>{ord.payment_method}</strong> • Total:{' '}
                      <strong>Rp {Number(ord.total_amount).toLocaleString('id-ID')}</strong>
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="inline-block px-3 py-1 rounded-full text-xs font-extrabold bg-white border border-stone-300 text-neutral-950">
                      {ord.order_status}
                    </span>
                    <p className="font-mono text-xs font-bold text-[#9E211F] mt-1">
                      Resi: {ord.tracking_number || 'Belum Terbit'}
                    </p>
                  </div>
                </div>

                {/* PANEL AKSI: PERSETUJUAN MANUAL VS CEK RESI OTOMATIS & UBAH STATUS */}
                {isPendingApproval ? (
                  <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 flex flex-wrap items-center gap-2.5">
                    <input
                      type="text"
                      placeholder="Resi fisik kurir (kosongkan = terbit otomatis)"
                      value={customResiMap[ord.id] || ''}
                      onChange={(e) =>
                        setCustomResiMap((prev) => ({ ...prev, [ord.id]: e.target.value }))
                      }
                      className="flex-1 min-w-[220px] bg-white border border-stone-300 rounded-lg px-3 py-2 text-xs font-mono uppercase text-neutral-900"
                    />
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        runTrackingAction(ord.id, {
                          action: 'approve',
                          customTrackingNumber: customResiMap[ord.id] || '',
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {isBusy ? 'Memproses...' : 'Setujui & Terbitkan Resi'}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => runTrackingAction(ord.id, { action: 'reject' })}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Tolak
                    </button>
                  </div>
                ) : (
                  <div className="bg-white border border-stone-200/90 rounded-xl p-3.5 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => runTrackingAction(ord.id, { action: 'auto_check' })}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                      Cek Resi Otomatis
                    </button>

                    <input
                      type="text"
                      placeholder="Edit No. Resi Manual"
                      value={customResiMap[ord.id] || ''}
                      onChange={(e) =>
                        setCustomResiMap((prev) => ({ ...prev, [ord.id]: e.target.value }))
                      }
                      className="w-44 bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs font-mono uppercase text-neutral-900"
                    />

                    <select
                      value={manualStatusMap[ord.id] || ord.order_status}
                      onChange={(e) =>
                        setManualStatusMap((prev) => ({
                          ...prev,
                          [ord.id]: e.target.value,
                        }))
                      }
                      className="bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs font-semibold text-neutral-900"
                    >
                      <option value="Diproses">Diproses</option>
                      <option value="Dikirim">Dikirim</option>
                      <option value="Kendala Pengiriman">Kendala Pengiriman</option>
                      <option value="Terkirim">Terkirim</option>
                      <option value="Dibatalkan">Dibatalkan</option>
                    </select>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        runTrackingAction(ord.id, {
                          action: 'manual_status',
                          newStatus: manualStatusMap[ord.id],
                          customTrackingNumber: customResiMap[ord.id],
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold transition cursor-pointer"
                    >
                      <Truck className="w-3.5 h-3.5" /> Simpan Status Manual
                    </button>
                  </div>
                )}

                {/* RIWAYAT TIMELINE PELACAKAN RESI */}
                {history.length > 0 && (
                  <div className="pl-3 border-l-2 border-stone-300 space-y-2">
                    {[...history].reverse().map((log, idx) => (
                      <div key={idx} className="text-[11px] flex flex-wrap items-baseline gap-2">
                        <span
                          className={`px-1.5 py-0.2 rounded font-bold uppercase text-[9px] ${
                            log.source === 'admin_manual'
                              ? 'bg-neutral-900 text-white'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {log.source === 'admin_manual' ? 'Manual Admin' : 'Otomatis Sistem'}
                        </span>
                        <span className="font-bold text-neutral-900">{log.description}</span>
                        <span className="text-stone-400">
                          •{' '}
                          {log.timestamp
                            ? new Date(log.timestamp).toLocaleString('id-ID')
                            : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}