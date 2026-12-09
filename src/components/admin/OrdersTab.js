'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { CheckCircle2, XCircle, Mail, Copy } from 'lucide-react';

export default function OrdersTab({ orders = [], onReload }) {
  const [updatingId, setUpdatingId] = useState(null);

  const handleOrderStatusChange = async (orderId, newStatus) => {
    setUpdatingId(orderId);
    try {
      const { error } = await supabase
        .from('orders')
        .update({ order_status: newStatus })
        .eq('id', orderId);

      if (error) {
        alert('Gagal memperbarui status pesanan: ' + error.message);
        return;
      }
      if (onReload) await onReload();
    } finally {
      setUpdatingId(null);
    }
  };

  const handlePaymentStatusChange = async (orderId, newPaymentStatus) => {
    setUpdatingId(orderId);
    try {
      const { error } = await supabase
        .from('orders')
        .update({ payment_status: newPaymentStatus })
        .eq('id', orderId);

      if (error) {
        alert('Gagal memperbarui status pembayaran: ' + error.message);
        return;
      }
      if (onReload) await onReload();
    } finally {
      setUpdatingId(null);
    }
  };

  const handleReturDecision = async (orderId, decision) => {
    const isApproved = decision === 'approve';
    const nextStatus = isApproved ? 'Retur Disetujui' : 'Selesai';
    const confirmText = isApproved
      ? 'Setujui pengajuan retur pesanan ini?'
      : 'Tolak pengajuan retur dan kembalikan status pesanan menjadi Selesai?';

    if (!confirm(confirmText)) return;

    setUpdatingId(orderId);
    try {
      const { error } = await supabase
        .from('orders')
        .update({ order_status: nextStatus })
        .eq('id', orderId);

      if (error) {
        alert('Gagal memproses keputusan retur: ' + error.message);
        return;
      }

      alert(
        isApproved
          ? 'Retur disetujui. Status di halaman pembeli otomatis diperbarui menjadi Retur Disetujui.'
          : 'Pengajuan retur ditolak dan status pesanan dikembalikan menjadi Selesai.'
      );
      if (onReload) await onReload();
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 shadow-sm border border-stone-200/90 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold text-neutral-950">
            Daftar Pesanan Masuk, Update Status &amp; Retur
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Nomor resi otomatis terbit saat pembayaran lunas/COD. Kelola status pengiriman &amp; pengajuan retur di sini.
          </p>
        </div>
      </div>

      {orders.length === 0 ? (
        <p className="text-sm text-stone-500 py-8 text-center">
          Belum ada pesanan masuk.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 text-[11px] font-extrabold uppercase tracking-wider text-stone-500">
                <th className="py-3 pr-4">Pembeli &amp; Produk</th>
                <th className="py-3 px-4">Total &amp; Pembayaran</th>
                <th className="py-3 pl-4">Status Pesanan &amp; Retur</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200/80 align-top">
              {orders.map((order) => {
                const buyerName = order.profiles?.full_name || 'Pelanggan';
                const buyerEmail = order.profiles?.email || '';
                const isUpdating = updatingId === order.id;

                return (
                  <tr key={order.id} className="hover:bg-stone-50/70 transition">
                    {/* Kolom 1: Pembeli & Produk */}
                    <td className="py-4 pr-4 space-y-1.5 max-w-md">
                      <div className="flex items-center gap-2">
                        <p className="font-extrabold text-sm text-neutral-950">
                          {buyerName}
                        </p>
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-stone-100 text-stone-600">
                          #{order.id.slice(0, 8).toUpperCase()}
                        </span>
                      </div>

                      {buyerEmail && (
                        <p className="text-xs text-stone-500">{buyerEmail}</p>
                      )}

                      <p className="text-xs text-stone-600 leading-relaxed">
                        <span className="font-semibold text-neutral-800">Alamat:</span>{' '}
                        {order.shipping_address} ({order.shipping_courier})
                      </p>

                      <div className="pt-1 space-y-0.5">
                        {order.order_items?.map((item, idx) => (
                          <p
                            key={idx}
                            className="text-xs font-bold text-neutral-900"
                          >
                            {item.products?.name || 'Produk'}
                            {item.variant_label ? ` (${item.variant_label})` : ''} (
                            {item.quantity}x)
                          </p>
                        ))}
                      </div>
                    </td>

                    {/* Kolom 2: Total & Pembayaran */}
                    <td className="py-4 px-4 space-y-2 whitespace-nowrap">
                      <p className="text-sm font-extrabold text-neutral-950">
                        Rp {Number(order.total_amount || 0).toLocaleString('id-ID')}
                      </p>
                      <p className="text-xs text-stone-500 max-w-[180px] whitespace-normal">
                        {order.payment_method}
                      </p>
                      <select
                        value={order.payment_status}
                        disabled={isUpdating}
                        onChange={(e) =>
                          handlePaymentStatusChange(order.id, e.target.value)
                        }
                        className="border border-stone-300 rounded-xl px-3 py-1.5 text-xs font-bold bg-white text-neutral-900 focus:outline-none focus:border-neutral-950"
                      >
                        <option value="pending">pending (Belum Bayar)</option>
                        <option value="paid">paid (Lunas)</option>
                        <option value="cod">cod (Bayar di Tempat)</option>
                      </select>
                    </td>

                    {/* Kolom 3: Status Pesanan, Resi Otomatis & Keputusan Retur */}
                    <td className="py-4 pl-4 space-y-2.5 min-w-[250px]">
                      <select
                        value={order.order_status}
                        disabled={isUpdating}
                        onChange={(e) =>
                          handleOrderStatusChange(order.id, e.target.value)
                        }
                        className={`w-full max-w-[220px] border rounded-xl px-3 py-1.5 text-xs font-bold focus:outline-none ${
                          order.order_status === 'Retur'
                            ? 'border-red-300 bg-red-50 text-red-800'
                            : order.order_status === 'Retur Disetujui'
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                            : 'border-stone-300 bg-white text-neutral-900'
                        }`}
                      >
                        <option value="Menunggu Pembayaran">
                          Menunggu Pembayaran
                        </option>
                        <option value="Diproses">Diproses</option>
                        <option value="Dikirim">Dikirim</option>
                        <option value="Selesai">Selesai</option>
                        <option value="Retur">Retur (Menunggu Tinjauan)</option>
                        <option value="Retur Disetujui">Retur Disetujui</option>
                      </select>

                      {/* Info Resi Otomatis */}
                      <div className="flex items-center gap-1.5 text-xs text-stone-600">
                        <span>Resi:</span>
                        <strong className="font-mono text-neutral-950">
                          {order.tracking_number || 'Menunggu pembayaran'}
                        </strong>
                        {order.tracking_number && (
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(order.tracking_number);
                              alert('Nomor resi disalin!');
                            }}
                            title="Salin nomor resi"
                            className="p-1 rounded-md hover:bg-stone-200 text-stone-600 transition"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      {/* Panel Tindak Lanjut Retur */}
                      {(order.return_reason ||
                        order.order_status === 'Retur' ||
                        order.order_status === 'Retur Disetujui') && (
                        <div
                          className={`p-3 rounded-2xl border text-xs space-y-2 ${
                            order.order_status === 'Retur Disetujui'
                              ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                              : 'bg-red-50 border-red-200 text-red-800'
                          }`}
                        >
                          <p className="font-bold">
                            {order.order_status === 'Retur Disetujui'
                              ? 'Retur Telah Disetujui'
                              : 'Pengajuan Retur Pembeli'}
                          </p>

                          <p className="leading-relaxed">
                            Alasan Retur:{' '}
                            <span className="font-semibold">
                              {order.return_reason || '-'}
                            </span>
                          </p>

                          {order.order_status === 'Retur' && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() =>
                                  handleReturDecision(order.id, 'approve')
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-stone-400 text-white font-bold text-[11px] transition"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> Setujui Retur
                              </button>

                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() =>
                                  handleReturDecision(order.id, 'reject')
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:bg-stone-400 text-white font-bold text-[11px] transition"
                              >
                                <XCircle className="w-3.5 h-3.5" /> Tolak Retur
                              </button>

                              {buyerEmail && (
                                <a
                                  href={`mailto:${buyerEmail}?subject=${encodeURIComponent(
                                    `Konfirmasi Bukti Retur Pesanan #${order.id
                                      .slice(0, 8)
                                      .toUpperCase()} - Toko Merchandise Marvel`
                                  )}&body=${encodeURIComponent(
                                    `Halo ${buyerName},\n\nKami telah menerima pengajuan retur Anda untuk pesanan #${order.id
                                      .slice(0, 8)
                                      .toUpperCase()} dengan alasan: "${
                                      order.return_reason || '-'
                                    }".\n\nMohon balas email ini dengan melampirkan foto/video bukti kondisi produk agar tim kami dapat segera memproses pengembalian Anda.\n\nTerima kasih,\nToko Merchandise Marvel`
                                  )}`}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-red-300 text-red-700 hover:bg-red-100 font-bold text-[11px] transition"
                                >
                                  <Mail className="w-3.5 h-3.5" /> Minta Bukti Email
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}