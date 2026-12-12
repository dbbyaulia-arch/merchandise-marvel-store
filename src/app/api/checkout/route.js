import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';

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
      totalAmount,
      shippingCourier,
      shippingCost,
      shippingAddress,
      shippingLat,
      shippingLng,
      paymentMethod,
      voucherCode,
      discountAmount,
    } = body;

    if (!userId || !items?.length) {
      return NextResponse.json(
        { error: 'Data pesanan atau pengguna tidak lengkap' },
        { status: 400 }
      );
    }

    const resolvedVoucherCode = (voucherCode || body.voucher_code || '')
      .toString()
      .trim()
      .toUpperCase() || null;
    const resolvedDiscountAmount = Number(
      discountAmount ?? body.discount_amount ?? 0
    );

    // 0. Pastikan akun pembeli tercatat di tabel profiles sebelum membuat pesanan
    await supabase.from('profiles').upsert(
      {
        id: userId,
        email: customerEmail,
        full_name: customerName || customerEmail?.split('@')[0] || 'Pelanggan',
      },
      { onConflict: 'id', ignoreDuplicates: true }
    );

    const isCOD = paymentMethod === 'COD';

    // 1. Simpan pesanan beserta titik koordinat pin peta & kode voucher ke tabel orders
    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .insert([
        {
          user_id: userId,
          total_amount: Number(totalAmount),
          shipping_courier: shippingCourier,
          shipping_cost: Number(shippingCost || 0),
          shipping_address: shippingAddress,
          shipping_lat: shippingLat || -7.2575,
          shipping_lng: shippingLng || 112.7521,
          payment_method: paymentMethod,
          payment_status: isCOD ? 'cod' : 'pending',
          order_status: isCOD ? 'Diproses' : 'Menunggu Pembayaran',
          voucher_code: resolvedVoucherCode,
          discount_amount: resolvedDiscountAmount,
        },
      ])
      .select()
      .single();

    if (orderErr) throw new Error(orderErr.message);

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

    // 3. Kirim Email Notifikasi Pesanan Dibuat via Gmail SMTP
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS && customerEmail) {
      try {
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
          },
        });

        const voucherEmailLine = resolvedVoucherCode
          ? `<li><strong>Voucher Promo:</strong> ${resolvedVoucherCode} (-Rp ${resolvedDiscountAmount.toLocaleString('id-ID')})</li>`
          : '';

        await transporter.sendMail({
          from: `"Toko Merchandise Marvel" <${process.env.EMAIL_USER}>`,
          to: customerEmail,
          subject: `Konfirmasi Pesanan #${order.id.slice(0, 8).toUpperCase()} - Toko Merchandise Marvel`,
          html: `
            <h3>Halo ${customerName || 'Pelanggan'},</h3>
            <p>Pesanan Anda telah berhasil dicatat dengan rincian berikut:</p>
            <ul>
              <li><strong>ID Pesanan:</strong> #${order.id.slice(0, 8).toUpperCase()}</li>
              ${voucherEmailLine}
              <li><strong>Total Tagihan:</strong> Rp ${Number(totalAmount).toLocaleString('id-ID')}</li>
              <li><strong>Metode Pembayaran:</strong> ${paymentMethod}</li>
              <li><strong>Kurir & Alamat:</strong> ${shippingCourier} - ${shippingAddress}</li>
            </ul>
            <p><strong>Produk Dipesan:</strong></p>
            <ul>${emailItemLines.join('')}</ul>
            <p>Pantau status pesanan Anda melalui menu <strong>Pesanan</strong> di aplikasi Toko Merchandise Marvel.</p>
          `,
        });
      } catch (mailErr) {
        console.error('Gagal mengirim email pesanan:', mailErr.message);
      }
    }

    // 4. Jika COD, langsung kembalikan sukses tanpa redirect payment gateway
    if (isCOD) {
      return NextResponse.json({ success: true, orderId: order.id });
    }

    // 5. Buat Tautan Pembayaran di Mayar (QRIS, E-Wallet, Virtual Account)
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
        amount: Number(totalAmount),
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
      paymentUrl,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}