import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

function mapCourierCode(shippingCourier = '') {
  const lower = shippingCourier.toLowerCase();
  if (lower.includes('j&t') || lower.includes('jnt')) return { code: 'jnt', prefix: 'JT' };
  if (lower.includes('sicepat')) return { code: 'sicepat', prefix: 'SCP' };
  return { code: 'jne', prefix: 'JNE' };
}

export async function bookAndGenerateResi(orderId) {
  const { data: order, error: orderErr } = await supabase
    .from('orders')
    .select('*, order_items(quantity, price, products(name))')
    .eq('id', orderId)
    .single();

  if (orderErr || !order) {
    throw new Error('Pesanan tidak ditemukan');
  }

  // Hindari pembuatan resi ganda jika sudah pernah diterbitkan
  if (order.tracking_number) {
    return {
      success: true,
      trackingNumber: order.tracking_number,
      alreadyBooked: true,
    };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('email, full_name')
    .eq('id', order.user_id)
    .maybeSingle();

  const { code: courierCompany, prefix } = mapCourierCode(order.shipping_courier);
  const biteshipKey = (process.env.BITESHIP_API_KEY || '').trim();
  let waybillId = null;

  if (biteshipKey) {
    try {
      const itemsPayload = (order.order_items || []).map((item) => ({
        name: item.products?.name || 'Produk TokoKita',
        description: 'Pesanan TokoKita',
        value: Math.max(1000, Number(item.price || 50000)),
        quantity: Number(item.quantity || 1),
        weight: 500,
      }));

      const biteshipRes = await fetch('https://api.biteship.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: biteshipKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          shipper_contact_name: 'Gudang TokoKita',
          shipper_contact_phone: '081234567890',
          shipper_contact_email: process.env.EMAIL_USER || 'admin@tokokita.id',
          shipper_organization: 'TokoKita Surabaya',
          origin_contact_name: 'Gudang TokoKita',
          origin_contact_phone: '081234567890',
          origin_address: 'Jl. Teknik Kimia, Keputih, Sukolilo, Surabaya',
          origin_coordinate: { latitude: -7.2819, longitude: 112.7953 },
          destination_contact_name: profile?.full_name || 'Pelanggan TokoKita',
          destination_contact_phone: '081234567891',
          destination_contact_email: profile?.email || 'pembeli@tokokita.id',
          destination_address: order.shipping_address || 'Surabaya, Jawa Timur',
          destination_coordinate: {
            latitude: Number(order.shipping_lat || -7.2575),
            longitude: Number(order.shipping_lng || 112.7521),
          },
          courier_company: courierCompany,
          courier_type: 'reg',
          delivery_type: 'now',
          items: itemsPayload.length
            ? itemsPayload
            : [{ name: 'Paket TokoKita', value: 50000, quantity: 1, weight: 500 }],
        }),
      });

      const biteshipData = await biteshipRes.json();
      waybillId =
        biteshipData?.courier?.waybill_id ||
        biteshipData?.waybill_id ||
        null;
    } catch (bsErr) {
      console.error('Biteship API fallback ke resi otomatis:', bsErr.message);
    }
  }

  // Fallback nomor resi otomatis jika Biteship Sandbox tidak mengembalikan waybill_id
  if (!waybillId) {
    const randomDigits = Math.floor(100000000 + Math.random() * 900000000);
    waybillId = `${prefix}-${randomDigits}`;
  }

  const nowIso = new Date().toISOString();

  // Set last_notified_stage = 0 agar email tahap 1 (Resi Terbit) masuk tepat 1 menit
  // setelah email konfirmasi pesanan/pembayaran, bukan di detik yang sama.
  await supabase
    .from('orders')
    .update({
      tracking_number: waybillId,
      order_status: 'Dikirim',
      shipped_at: nowIso,
      last_notified_stage: 0,
    })
    .eq('id', orderId);

  return {
    success: true,
    trackingNumber: waybillId,
  };
}