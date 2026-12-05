'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Send } from 'lucide-react';

export default function OrdersTab({ orders, onReload }) {
  const [resiInputs, setResiInputs] = useState({});

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    await supabase.from('orders').update({ order_status: newStatus }).eq('id', orderId);
    onReload();
  };

  const handleUpdatePaymentStatus = async (orderId, newPayStatus) => {
    await supabase.from('orders').update({ payment_status: newPayStatus }).eq('id', orderId);
    onReload();
  };

  const handleShipOrder = async (order) => {
    const trackingNumber = resiInputs[order.id] || `RESI-${Date.now().toString().slice(-6)}`;
    await supabase
      .from('orders')
      .update({ order_status: 'Dikirim', tracking_number: trackingNumber })
      .eq('id', order.id);

    if (order.profiles?.email) {
      await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: order.profiles.email,
          customerName: order.profiles.full_name || 'Pelanggan',
          orderId: order.id,
          statusTitle: 'Pesanan Anda Telah Dikirim',
          message:
            'Paket Anda telah diserahkan ke kurir. Gunakan nomor resi di bawah ini untuk pelacakan.',
          courier: order.shipping_courier,
          trackingNumber,
        }),
      });
    }

    alert(`Status diubah menjadi Dikirim dengan Resi ${trackingNumber} & notifikasi email terkirim!`);
    onReload();
  };

  const handleBookBiteship = async (orderId) => {
    try {
      const res = await fetch('/api/track-resi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId }),
      });
      const data = await res.json();
      if (data.error) return alert(data.error);
      alert(`Resi otomatis aktif: ${data.trackingNumber}`);
      onReload();
    } catch (err) {
      alert(`Gagal menerbitkan resi otomatis: ${err.message}`);
    }
  };

  return (
    <div className="bg-[#FAF9F6] rounded-2xl border border-stone-200/90 p-6 shadow-2xs space-y-4">
      <h2 className="text-lg font-extrabold text-neutral-950">
        Daftar Pesanan Masuk, Update Status &amp; Resi
      </h2>

      {orders.length === 0 ? (
        <p className="text-sm text-stone-500 py-8 text-center">Belum ada pesanan masuk.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-100/80 text-stone-700 text-xs uppercase">
                <th className="p-3">Pembeli &amp; Produk</th>
                <th className="p-3">Total &amp; Pembayaran</th>
                <th className="p-3">Status Pesanan</th>
                <th className="p-3">Input Resi &amp; Kirim Email</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-b border-stone-200/70 align-top">
                  <td className="p-3 space-y-1">
                    <p className="font-bold text-neutral-950">
                      {o.profiles?.full_name || 'Pembeli'}
                    </p>
                    <p className="text-xs text-stone-500">{o.profiles?.email}</p>
                    <p className="text-xs text-stone-600">
                      <strong>Alamat:</strong> {o.shipping_address} ({o.shipping_courier})
                    </p>
                    <p className="text-xs text-neutral-900 font-semibold">
                      {o.order_items
                        ?.map(
                          (it) =>
                            `${it.products?.name}${it.variant_label ? ` [${it.variant_label}]` : ''} (${it.quantity}x)`
                        )
                        .join(', ')}
                    </p>
                  </td>

                  <td className="p-3 space-y-1.5">
                    <p className="font-bold text-neutral-950">
                      Rp {Number(o.total_amount).toLocaleString('id-ID')}
                    </p>
                    <p className="text-xs text-stone-500">{o.payment_method}</p>
                    <select
                      value={o.payment_status}
                      onChange={(e) => handleUpdatePaymentStatus(o.id, e.target.value)}
                      className="border border-stone-300 rounded-lg px-2 py-1 text-xs font-medium bg-white text-neutral-950"
                    >
                      <option value="pending">pending</option>
                      <option value="paid">paid (Lunas)</option>
                      <option value="cod">cod</option>
                    </select>
                  </td>

                  <td className="p-3 space-y-1.5">
                    <select
                      value={o.order_status}
                      onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                      className="border border-stone-300 rounded-lg px-2 py-1 text-xs font-semibold text-neutral-950 bg-stone-100"
                    >
                      <option value="Menunggu Pembayaran">Menunggu Pembayaran</option>
                      <option value="Diproses">Diproses</option>
                      <option value="Dikirim">Dikirim</option>
                      <option value="Selesai">Selesai</option>
                      <option value="Retur">Retur</option>
                      <option value="Retur Disetujui">Retur Disetujui</option>
                    </select>
                    {o.tracking_number && (
                      <p className="text-xs text-neutral-800">
                        Resi: <strong>{o.tracking_number}</strong>
                      </p>
                    )}
                    {o.return_reason && (
                      <p className="text-xs text-red-600 bg-red-50 p-1.5 rounded-lg">
                        Alasan Retur: {o.return_reason}
                      </p>
                    )}
                  </td>

                  <td className="p-3 space-y-2">
                    <div className="flex gap-1.5">
                      <input
                        placeholder="Input No. Resi"
                        value={resiInputs[o.id] || ''}
                        onChange={(e) =>
                          setResiInputs({ ...resiInputs, [o.id]: e.target.value })
                        }
                        className="border border-stone-300 bg-white text-neutral-950 placeholder:text-stone-400 px-2.5 py-1.5 rounded-lg text-xs w-32"
                      />
                      <button
                        onClick={() => handleShipOrder(o)}
                        className="bg-neutral-950 hover:bg-neutral-800 text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition"
                      >
                        <Send className="w-3.5 h-3.5" /> Kirim
                      </button>
                    </div>
                    <button
                      onClick={() => handleBookBiteship(o.id)}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition"
                    >
                      Booking Biteship (Resi Otomatis)
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}