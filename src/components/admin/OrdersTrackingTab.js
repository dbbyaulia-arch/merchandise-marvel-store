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
} from 'lucide-react';

const HUB_STAGES = [
  { step: 1, label: 'Tahap 1 — Resi Terbit (Menunggu Pick-up Gudang Surabaya)' },
  { step: 2, label: 'Tahap 2 — Barang Diambil Kurir (Gerai Pick-up Surabaya Timur)' },
  { step: 3, label: 'Tahap 3 — Transit Pusat Sortir (Hub Gateway Surabaya)' },
  { step: 4, label: 'Tahap 4 — Kurir Sedang Menuju Alamat Tujuan' },
  { step: 5, label: 'Tahap 5 — Paket Tiba & Diterima (Selesai)' },
];

export default function OrdersTrackingTab({ onReload }) {
  const [orders, setOrders] = useState([]);
  const [fulfillmentSetting, setFulfillmentSetting] = useState('hybrid');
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
    const lower = String(order.shipping_courier || '').toLowerCase();
    let prefix = 'JNE';
    if (lower.includes('j&t') || lower.includes('jnt')) prefix = 'JT';
    else if (lower.includes('sicepat')) prefix = 'SC';

    const generated = `${prefix}-${Math.floor(100000000 + Math.random() * 900000000)}`;
    setCustomResiMap((prev) => ({ ...prev, [order.id]: generated }));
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
      {/* SAKELAR PENGATURAN GLOBAL: OTOMATIS VS MANUAL */}
      <div className="bg-[#FAF9F6] border border-stone-200/90 rounded-2xl p-5 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#9E211F]" />
            <h2 className="text-sm font-extrabold text-neutral-950">
              Pengaturan Mode Pemrosesan &amp; Pelacakan Hub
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
              desc: 'Pembayaran Online otomatis berjalan; COD dikontrol manual oleh Admin.',
            },
            {
              id: 'auto',
              title: 'Simulasi Otomatis Penuh',
              desc: 'Resi langsung terbit dan perpindahan Hub berjalan otomatis tiap 15 detik.',
            },
            {
              id: 'manual',
              title: 'Kontrol Manual Admin',
              desc: 'Penerbitan resi dan perpindahan tiap Hub (Gateway Surabaya, dll.) diatur manual.',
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

      {/* DAFTAR PESANAN & KONTROL RESI + HUB MANUAL/OTOMATIS */}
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

                      {isManualMode ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                          <UserCheck className="w-3 h-3" /> Mode Manual Hub
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                          <Bot className="w-3 h-3" /> Mode Otomatis (15 dtk)
                        </span>
                      )}

                      {!isPendingApproval && (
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
                      {ord.order_status} (Tahap {ord.last_notified_stage || 0}/5)
                    </span>
                    <p className="font-mono text-xs font-bold text-[#9E211F] mt-1">
                      Resi: {ord.tracking_number || 'Belum Terbit'}
                    </p>
                  </div>
                </div>

                {/* PANEL AKSI: PERSETUJUAN AWAL VS KONTROL HUB MANUAL / OTOMATIS */}
                {isPendingApproval ? (
                  <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        placeholder="Ketik resi manual atau klik Generate..."
                        value={customResiMap[ord.id] || ''}
                        onChange={(e) =>
                          setCustomResiMap((prev) => ({ ...prev, [ord.id]: e.target.value }))
                        }
                        className="flex-1 min-w-[200px] bg-white border border-stone-300 rounded-lg px-3 py-2 text-xs font-mono uppercase text-neutral-900"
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
                      Tahan perpindahan Hub di mode Manual Admin (hapus centang jika ingin otomatis 15 detik)
                    </label>
                  </div>
                ) : (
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