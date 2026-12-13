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
  Sparkles,
  ArrowLeftRight,
  RotateCcw,
} from 'lucide-react';

const HUB_STAGES = [
  { step: 1, label: 'Tahap 1 — Resi Terbit (Menunggu Pick-up Gudang Surabaya)' },
  { step: 2, label: 'Tahap 2 — Barang Diambil Kurir (Gerai Pick-up Surabaya Timur)' },
  { step: 3, label: 'Tahap 3 — Transit Pusat Sortir (Hub Gateway Surabaya)' },
  { step: 4, label: 'Tahap 4 — Kurir Sedang Menuju Alamat Tujuan' },
  { step: 5, label: 'Tahap 5 — Paket Tiba & Diterima (Selesai)' },
];

function generateResiCode(courier = 'JNE Reguler') {
  const lower = String(courier).toLowerCase();
  let prefix = 'JNE';
  if (lower.includes('j&t') || lower.includes('jnt')) prefix = 'JT';
  else if (lower.includes('sicepat')) prefix = 'SC';

  const randomDigits = Math.floor(100000000 + Math.random() * 900000000);
  return `${prefix}-${randomDigits}`;
}

function getStageDetails(stageNum, order, trackingNumber) {
  const stages = {
    1: {
      status: 'Diproses',
      title: `Resi Terbit (${trackingNumber || '-'}) - Menunggu Penjemputan Kurir`,
      location: 'Gudang Pusat Toko Merchandise Marvel, Sukolilo, Surabaya',
    },
    2: {
      status: 'Dikirim',
      title: `Barang Diambil oleh Kurir ${order.shipping_courier}`,
      location: 'Gerai Pick-up Ekspedisi Surabaya Timur',
    },
    3: {
      status: 'Dikirim',
      title: `Paket Tiba & Transit di Pusat Sortir (Hub Gateway Surabaya)`,
      location: 'Hub Sortir Utama Surabaya',
    },
    4: {
      status: 'Dikirim',
      title: `Kurir Sedang Menuju Alamat Tujuan Anda`,
      location: order.shipping_address || 'Area Pengantaran Tujuan',
    },
    5: {
      status: 'Selesai',
      title: `Paket Telah Tiba & Diterima di Tujuan`,
      location: order.shipping_address || 'Alamat Penerima',
    },
  };
  return stages[stageNum] || stages[1];
}

export default function OrdersTrackingTab({ onReload }) {
  const [orders, setOrders] = useState([]);
  const [fulfillmentSetting, setFulfillmentSetting] = useState('manual');
  const [savingSetting, setSavingSetting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyOrderId, setBusyOrderId] = useState('');
  const [customResiMap, setCustomResiMap] = useState({});
  const [manualStageMap, setManualStageMap] = useState({});
  const [keepManualOnApproveMap, setKeepManualOnApproveMap] = useState({});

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

    const stageDrafts = {};
    const resiDrafts = {};
    const approveManualDrafts = {};
    rows.forEach((o) => {
      const currentStep = Number(o.last_notified_stage || 1);
      stageDrafts[o.id] = Math.min(5, Math.max(1, currentStep));
      resiDrafts[o.id] = o.tracking_number || '';
      approveManualDrafts[o.id] = true;
    });
    setManualStageMap(stageDrafts);
    setCustomResiMap(resiDrafts);
    setKeepManualOnApproveMap(approveManualDrafts);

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

  const handleGenerateLocalResi = (order) => {
    const generated = generateResiCode(order.shipping_courier);
    setCustomResiMap((prev) => ({ ...prev, [order.id]: generated }));
  };

  const executeDirectSupabaseUpdate = async (orderId, payload) => {
    const targetOrder = orders.find((o) => o.id === orderId);
    if (!targetOrder) throw new Error('Data pesanan tidak ditemukan.');

    const nowIso = new Date().toISOString();
    const existingHistory = Array.isArray(targetOrder.tracking_history)
      ? targetOrder.tracking_history
      : [];
    const { action } = payload;

    let updateFields = {};

    if (action === 'reset_to_pending') {
      updateFields = {
        approval_status: 'pending_approval',
        fulfillment_mode: 'manual',
        tracking_number: null,
        order_status: 'Menunggu ACC Admin',
        last_notified_stage: 0,
        tracking_history: [
          ...existingHistory,
          {
            step: 0,
            status: 'Menunggu ACC Admin',
            description: 'Pesanan dikembalikan ke antrean ACC manual & penerbitan resi Admin',
            location: 'Admin Panel',
            timestamp: nowIso,
            source: 'admin_manual',
          },
        ],
      };
    } else if (action === 'toggle_mode') {
      updateFields = {
        fulfillment_mode: payload.targetMode === 'manual' ? 'manual' : 'auto',
        shipped_at: nowIso,
      };
    } else if (action === 'approve') {
      const manualResi = String(payload.customTrackingNumber || '').trim().toUpperCase();
      const finalResi =
        manualResi || targetOrder.tracking_number || generateResiCode(targetOrder.shipping_courier);
      const nextMode = payload.keepManualMode ? 'manual' : 'auto';
      const stageInfo = getStageDetails(1, targetOrder, finalResi);

      updateFields = {
        approval_status: 'approved',
        fulfillment_mode: nextMode,
        tracking_number: finalResi,
        order_status: 'Diproses',
        last_notified_stage: 1,
        shipped_at: nowIso,
        tracking_history: [
          ...existingHistory,
          {
            step: 1,
            status: 'Diproses',
            description: `Pengiriman di-ACC Admin & nomor resi ${finalResi} diterbitkan`,
            location: stageInfo.location,
            timestamp: nowIso,
            source: 'admin_manual',
          },
        ],
      };
    } else if (action === 'reject') {
      updateFields = {
        approval_status: 'rejected',
        order_status: 'Dibatalkan',
      };
    } else if (action === 'manual_stage') {
      const stageNum = Math.min(5, Math.max(1, Number(payload.stageNumber || 1)));
      const inputResi = String(payload.customTrackingNumber || '').trim().toUpperCase();
      const finalResi =
        inputResi || targetOrder.tracking_number || generateResiCode(targetOrder.shipping_courier);
      const stageInfo = getStageDetails(stageNum, targetOrder, finalResi);

      updateFields = {
        approval_status: 'approved',
        fulfillment_mode: 'manual',
        tracking_number: finalResi,
        order_status: stageInfo.status,
        last_notified_stage: stageNum,
        shipped_at: nowIso,
        tracking_history: [
          ...existingHistory,
          {
            step: stageNum,
            status: stageInfo.status,
            description: stageInfo.title,
            location: stageInfo.location,
            timestamp: nowIso,
            source: 'admin_manual',
          },
        ],
      };
    } else if (action === 'auto_check') {
      const currentStage = Number(targetOrder.last_notified_stage || 0);
      if (currentStage >= 5) {
        return {
          unchanged: true,
          message: 'Pesanan sudah mencapai tahap akhir (Terkirim / Selesai).',
          order: targetOrder,
        };
      }

      const nextStage = currentStage + 1;
      const finalResi =
        targetOrder.tracking_number || generateResiCode(targetOrder.shipping_courier);
      const stageInfo = getStageDetails(nextStage, targetOrder, finalResi);

      updateFields = {
        approval_status: 'approved',
        tracking_number: finalResi,
        order_status: stageInfo.status,
        last_notified_stage: nextStage,
        shipped_at: nowIso,
        tracking_history: [
          ...existingHistory,
          {
            step: nextStage,
            status: stageInfo.status,
            description: stageInfo.title,
            location: stageInfo.location,
            timestamp: nowIso,
            source: 'system_auto',
          },
        ],
      };
    }

    const { data: updated, error } = await supabase
      .from('orders')
      .update(updateFields)
      .eq('id', orderId)
      .select('*, profiles(full_name, email)')
      .single();

    if (error) throw new Error(error.message);
    return { order: updated };
  };

  const runTrackingAction = async (orderId, payload) => {
    setBusyOrderId(orderId);
    try {
      let data = null;

      const res = await fetch('/api/orders/tracking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, ...payload }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal memperbarui resi');
      } else {
        data = await executeDirectSupabaseUpdate(orderId, payload);
      }

      if (data?.unchanged && data?.message) {
        alert(data.message);
      }

      if (data?.order) {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, ...data.order } : o)));
        setManualStageMap((prev) => ({
          ...prev,
          [orderId]: Math.min(5, Math.max(1, Number(data.order.last_notified_stage || 1))),
        }));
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
      {/* SAKELAR PENGATURAN GLOBAL: MANUAL ADMIN VS OTOMATIS */}
      <div className="bg-[#FAF9F6] border border-stone-200/90 rounded-2xl p-5 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#9E211F]" />
            <h2 className="text-sm font-extrabold text-neutral-950">
              Mode Pemrosesan Pesanan Baru (Manual Admin vs Otomatis)
            </h2>
          </div>
          {savingSetting && (
            <span className="text-[11px] font-semibold text-stone-500">Menyimpan...</span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            {
              id: 'manual',
              title: 'Kontrol Manual Admin (Wajib ACC)',
              desc: 'Pesanan masuk antrean ACC Admin dulu. Admin generate/input resi & atur Hub manual.',
            },
            {
              id: 'hybrid',
              title: 'Campuran Pintar (Hybrid)',
              desc: 'Pembayaran Online otomatis berjalan; COD wajib ACC & resi manual oleh Admin.',
            },
            {
              id: 'auto',
              title: 'Simulasi Otomatis Penuh',
              desc: 'Pesanan langsung di-ACC sistem, resi terbit otomatis, dan Hub jalan tiap 15 detik.',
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

      {/* DAFTAR PESANAN & KONTROL ACC MANUAL / OTOMATIS */}
      {loading ? (
        <div className="p-6 text-xs font-semibold text-stone-500">
          Memuat daftar pesanan &amp; status resi...
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => {
            const isPendingApproval = ord.approval_status === 'pending_approval';
            const isManualMode = ord.fulfillment_mode === 'manual';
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

                      {isPendingApproval ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-[#9E211F] text-white">
                          <Clock className="w-3 h-3" /> Menunggu ACC Pengiriman Admin
                        </span>
                      ) : isManualMode ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                          <UserCheck className="w-3 h-3" /> Mode Manual Hub
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                          <Bot className="w-3 h-3" /> Mode Otomatis (15 dtk)
                        </span>
                      )}

                      {!isPendingApproval && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              runTrackingAction(ord.id, {
                                action: 'toggle_mode',
                                targetMode: isManualMode ? 'auto' : 'manual',
                              })
                            }
                            className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white hover:bg-neutral-950 hover:text-white text-neutral-800 border border-stone-300 transition cursor-pointer"
                          >
                            <ArrowLeftRight className="w-3 h-3" />
                            {isManualMode ? 'Pindah ke Otomatis' : 'Pindah ke Manual'}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              runTrackingAction(ord.id, { action: 'reset_to_pending' })
                            }
                            className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 hover:bg-amber-600 hover:text-white text-amber-800 border border-amber-300 transition cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" /> Ulangi ACC Manual
                          </button>
                        </>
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
                      {ord.order_status} (Tahap {ord.last_notified_stage || 0}/5)
                    </span>
                    <p className="font-mono text-xs font-bold text-[#9E211F] mt-1">
                      Resi: {ord.tracking_number || 'Belum Terbit'}
                    </p>
                  </div>
                </div>

                {/* PANEL 1: ACC PENGIRIMAN MANUAL + GENERATE / INPUT RESI */}
                {isPendingApproval ? (
                  <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3.5 space-y-2.5">
                    <p className="text-xs font-extrabold text-amber-900">
                      Verifikasi &amp; ACC Pengiriman Manual Admin
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        placeholder="Ketik no. resi manual atau klik Generate Resi..."
                        value={customResiMap[ord.id] || ''}
                        onChange={(e) =>
                          setCustomResiMap((prev) => ({ ...prev, [ord.id]: e.target.value }))
                        }
                        className="flex-1 min-w-[210px] bg-white border border-stone-300 rounded-lg px-3 py-2 text-xs font-mono uppercase text-neutral-900"
                      />
                      <button
                        type="button"
                        onClick={() => handleGenerateLocalResi(ord)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-white hover:bg-stone-100 border border-stone-300 text-neutral-900 text-xs font-bold cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-600" /> Generate Resi
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runTrackingAction(ord.id, {
                            action: 'approve',
                            customTrackingNumber: customResiMap[ord.id] || '',
                            keepManualMode: keepManualOnApproveMap[ord.id] ?? true,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {isBusy ? 'Memproses...' : 'ACC Pengiriman & Terbitkan Resi'}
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

                    <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-neutral-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={keepManualOnApproveMap[ord.id] ?? true}
                        onChange={(e) =>
                          setKeepManualOnApproveMap((prev) => ({
                            ...prev,
                            [ord.id]: e.target.checked,
                          }))
                        }
                        className="rounded border-stone-400"
                      />
                      Setelah di-ACC, jalankan perpindahan Hub secara Manual (hapus centang jika ingin jalan otomatis tiap 15 detik)
                    </label>
                  </div>
                ) : (
                  /* PANEL 2: KONTROL HUB MANUAL & OTOMATIS UNTUK PESANAN AKTIF */
                  <div className="bg-white border border-stone-200/90 rounded-xl p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        placeholder="No. Resi Manual / Otomatis"
                        value={customResiMap[ord.id] || ''}
                        onChange={(e) =>
                          setCustomResiMap((prev) => ({ ...prev, [ord.id]: e.target.value }))
                        }
                        className="w-44 bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs font-mono uppercase text-neutral-900"
                      />
                      <button
                        type="button"
                        onClick={() => handleGenerateLocalResi(ord)}
                        className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-stone-100 hover:bg-stone-200 border border-stone-300 text-neutral-900 text-xs font-bold cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-600" /> Generate
                      </button>

                      <select
                        value={manualStageMap[ord.id] || 1}
                        onChange={(e) =>
                          setManualStageMap((prev) => ({
                            ...prev,
                            [ord.id]: Number(e.target.value),
                          }))
                        }
                        className="flex-1 min-w-[230px] bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-xs font-semibold text-neutral-900"
                      >
                        {HUB_STAGES.map((st) => (
                          <option key={st.step} value={st.step}>
                            {st.label}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runTrackingAction(ord.id, {
                            action: 'manual_stage',
                            stageNumber: manualStageMap[ord.id] || 1,
                            customTrackingNumber: customResiMap[ord.id] || '',
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold transition cursor-pointer"
                      >
                        <Truck className="w-3.5 h-3.5" /> Simpan Tahap Hub Manual
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => runTrackingAction(ord.id, { action: 'auto_check' })}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                        Majukan 1 Tahap Otomatis
                      </button>
                    </div>
                  </div>
                )}

                {/* RIWAYAT LOG PELACAKAN */}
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