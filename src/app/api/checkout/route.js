import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';
import { generateTrackingNumber } from '@/utils/shippingSimulator';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      userId,
      customerName,
      customerEmail,
      items,
      shippingCourier,
      shippingCost,
      shippingAddress,
      shippingLat,
      shippingLng,
      paymentMethod,
      voucherCode,
      discountAmount,
      simulationMode, // Opsional dari checkout demo: 'auto' | 'manual_approval' | 'store_default'
    } = body;

    if (!userId || !items?.length) {
      return NextResponse.json(
        { error: 'Data pesanan atau pengguna tidak lengkap' },
        { status: 400 }
      );
    }

    await supabase.from('profiles').upsert(
      {
        id: userId,
        email: customerEmail,
        full_name: customerName || customerEmail?.split('@')[0] || 'Pelanggan',
      },
      { onConflict: 'id', ignoreDuplicates: true }
    );

    const isCOD = paymentMethod === 'COD';
    const cleanVoucherCode = voucherCode ? String(voucherCode).trim().toUpperCase() : null;
    let verifiedDiscount = 0;

    // Validasi voucher (1x/akun & khusus 1 unit dari 1 produk target)
    if (cleanVoucherCode) {
      const { data: voucherRow, error: voucherErr } = await supabase
        .from('vouchers')
        .select('*')
        .eq('code', cleanVoucherCode)
        .eq('is_active', true)
        .maybeSingle();

      if (voucherErr || !voucherRow) {
        return NextResponse.json(
          { error: 'Kode voucher tidak valid atau sudah tidak aktif.' },
          { status: 400 }
        );
      }

      const { data: pastOrders } = await supabase
        .from('orders')
        .select('id, order_status')
        .eq('user_id', userId)
        .eq('voucher_code', cleanVoucherCode);

      const alreadyUsed = (pastOrders || []).some(
        (o) => !['Dibatalkan', 'Retur Disetujui'].includes(o.order_status)
      );

      if (alreadyUsed) {
        return NextResponse.json(
          {
            error: `Akun Anda sudah pernah menggunakan voucher ${cleanVoucherCode} (maksimal 1 kali per akun).`,
          },
          { status: 400 }
        );
      }

      const targetItem = voucherRow.product_id
        ? items.find((it) => it.id === voucherRow.product_id)
        : items[0];

      if (!targetItem) {
        return NextResponse.json(
          {
            error: `Voucher ${cleanVoucherCode} hanya berlaku untuk 1 produk tertentu yang tidak ada di keranjang Anda.`,
          },
          { status: 400 }
        );
      }

      const maxVoucherValue = Number(
        voucherRow.discount_amount ?? voucherRow.discount_value ?? discountAmount ?? 0
      );
      verifiedDiscount = Math.min(maxVoucherValue, Number(targetItem.price || 0));
    }

    const subtotalServer = items.reduce(
      (sum, it) => sum + Number(it.price || 0) * Number(it.quantity || 1),
      0
    );
    const finalTotalAmount = Math.max(
      0,
      subtotalServer + Number(shippingCost || 0) - verifiedDiscount
    );

    // Tentukan jalur pasca-checkout: 'auto' vs 'manual_approval'
    let effectiveFulfillmentMode = 'auto';
    if (simulationMode === 'auto' || simulationMode === 'manual_approval') {
      effectiveFulfillmentMode = simulationMode;
    } else {
      const { data: settingRow } = await supabase
        .from('store_settings')
        .select('checkout_fulfillment_mode')
        .eq('id', 'default')
        .maybeSingle();

      const storeMode = settingRow?.checkout_fulfillment_mode || 'hybrid';
      if (storeMode === 'manual') {
        effectiveFulfillmentMode = 'manual_approval';
      } else if (storeMode === 'auto') {
        effectiveFulfillmentMode = 'auto';
      } else {
        // Hybrid: Pembayaran non-tunai otomatis, COD wajib persetujuan admin
        effectiveFulfillmentMode = isCOD ? 'manual_approval' : 'auto';
      }
    }

    const nowIso = new Date().toISOString();
    const isAutoMode = effectiveFulfillmentMode === 'auto';
    const generatedResi = isAutoMode
      ? generateTrackingNumber(shippingCourier)
      : null;

    const initialHistory = isAutoMode
      ? [
          {
            step: 1,
            status: 'Dikirim',
            description: `Pesanan dikonfirmasi otomatis & nomor resi ${generatedResi} diterbitkan sistem (${shippingCourier})`,
            location: 'Gudang Pusat Surabaya',
            timestamp: nowIso,
            source: 'system_auto',
          },
        ]
      : [
          {
            step: 0,
            status: 'Menunggu Persetujuan Admin',
            description:
              'Pesanan diterima dan sedang menunggu verifikasi serta penerbitan resi oleh Admin',
            location: 'Sistem Toko',
            timestamp: nowIso,
            source: 'system_pending',
          },
        ];

    // 1. Simpan pesanan ke tabel orders
    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .insert([
        {
          user_id: userId,
          total_amount: finalTotalAmount,
          shipping_courier: shippingCourier,
          shipping_cost: Number(shippingCost || 0),
          shipping_address: shippingAddress,
          shipping_lat: shippingLat || -7.2575,
          shipping_lng: shippingLng || 112.7521,
          payment_method: paymentMethod,
          payment_status: isCOD ? 'cod' : 'pending',
          order_status: isAutoMode ? 'Dikirim' : 'Menunggu Persetujuan Admin',
          fulfillment_mode: effectiveFulfillmentMode,
          approval_status: isAutoMode ? 'approved' : 'pending_approval',
          tracking_number: generatedResi,
          tracking_history: initialHistory,
          shipped_at: isAutoMode ? nowIso : null,
          voucher_code: cleanVoucherCode,
          discount_amount: verifiedDiscount,
        },
      ])
      .select()
      .single();

    if (orderErr) throw new Error(orderErr.message);

    if (cleanVoucherCode) {
      await supabase.from('voucher_claims').upsert(
        {
          user_id: userId,
          voucher_code: cleanVoucherCode,
          is_used: true,
          used_at: nowIso,
        },
        { onConflict: 'user_id,voucher_code' }
      );
    }

    // 2. Simpan detail item ke tabel order_items & kurangi stok produk
    const emailItemLines = [];

    for (const item of items) {
      const resolvedVariantLabel =
        item.variant_label ||
        [item.selected_size, item.selected_color].filter(Boolean).join(' • ') ||
        null;

      await supabase.from('order_items').insert([
        {
          order_id: order.id,
          product_id: item.id,
          quantity: Number(item.quantity),
          price: Number(item.price),
          variant_label: resolvedVariantLabel,
        },
      ]);

      emailItemLines.push(
        `<li>${item.name}${resolvedVariantLabel ? ` (<strong>${resolvedVariantLabel}</strong>)` : ''} — ${item.quantity}x @ Rp ${Number(item.price).toLocaleString('id-ID')}</li>`
      );

      const { data: prod } = await supabase
        .from('products')
        .select('stock')
        .eq('id', item.id)
        .single();

      if (prod) {
        const updatedStock = Math.max(0, Number(prod.stock) - Number(item.quantity));
        await supabase.from('products').update({ stock: updatedStock }).eq('id', item.id);
      }
    }

    // 3. Kirim Email Notifikasi sesuai jalur (Otomatis langsung dapat Resi vs Manual menunggu persetujuan)
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS && customerEmail) {
      try {
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
          },
        });

        await transporter.sendMail({
          from: `"Toko Merchandise Marvel" <${process.env.EMAIL_USER}>`,
          to: customerEmail,
          subject: isAutoMode
            ? `Resi Terbit #${order.id.slice(0, 8).toUpperCase()} (${generatedResi}) - Toko Merchandise Marvel`
            : `Pesanan Menunggu Persetujuan #${order.id.slice(0, 8).toUpperCase()} - Toko Merchandise Marvel`,
          html: `
            <h3>Halo ${customerName || 'Pelanggan'},</h3>
            <p>${
              isAutoMode
                ? `Pesanan Anda langsung diproses otomatis dan nomor resi <strong>${generatedResi}</strong> telah diterbitkan.`
                : 'Pesanan Anda telah kami terima dan saat ini sedang menunggu persetujuan serta penerbitan nomor resi dari Admin.'
            }</p>
            <ul>
              <li><strong>ID Pesanan:</strong> #${order.id.slice(0, 8).toUpperCase()}</li>
              <li><strong>Nomor Resi (${shippingCourier}):</strong> ${
                generatedResi || 'Menunggu Persetujuan Admin'
              }</li>
              <li><strong>Total Tagihan:</strong> Rp ${finalTotalAmount.toLocaleString('id-ID')}</li>
              <li><strong>Alamat:</strong> ${shippingAddress}</li>
            </ul>
            <p><strong>Produk Dipesan:</strong></p>
            <ul>${emailItemLines.join('')}</ul>
          `,
        });
      } catch (mailErr) {
        console.error('Gagal mengirim email pesanan:', mailErr.message);
      }
    }

    if (isCOD) {
      return NextResponse.json({
        success: true,
        orderId: order.id,
        fulfillmentMode: effectiveFulfillmentMode,
        trackingNumber: generatedResi,
      });
    }

    const mayarBaseUrl = process.env.MAYAR_BASE_URL || 'https://api.mayar.club/hl/v1';
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

    const mayarRes = await fetch(`${mayarBaseUrl}/payment/create`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.MAYAR_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: customerName || 'Pelanggan Toko Merchandise Marvel',
        email: customerEmail,
        amount: finalTotalAmount,
        mobile: '081234567890',
        redirectUrl: `${siteUrl}/orders`,
        description: `Pembayaran Pesanan Toko Merchandise Marvel #${order.id.slice(0, 8).toUpperCase()}`,
        extraData: {
          orderId: order.id,
        },
      }),
    });

    const mayarData = await mayarRes.json();
    const paymentUrl =
      mayarData?.data?.link || mayarData?.paymentUrl || mayarData?.link || null;

    if (!paymentUrl) {
      return NextResponse.json(
        {
          error:
            mayarData?.messages ||
            mayarData?.message ||
            'Gagal membuat tautan pembayaran Mayar. Periksa MAYAR_API_KEY di .env.local.',
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      orderId: order.id,
      fulfillmentMode: effectiveFulfillmentMode,
      trackingNumber: generatedResi,
      paymentUrl,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}