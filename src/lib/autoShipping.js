import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export function generateResiNumber(courier = 'JNE Reguler') {
  const lower = String(courier || '').toLowerCase();
  let prefix = 'JNE';
  if (lower.includes('j&t') || lower.includes('jnt')) prefix = 'JT';
  else if (lower.includes('sicepat')) prefix = 'SC';

  const now = new Date();
  const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}${String(now.getDate()).padStart(2, '0')}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${dateStr}-${rand}`;
}

export async function bookAndGenerateResi(orderId, options = {}) {
  const { data: order, error } = await supabase
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .single();

  if (error || !order) {
    return { success: false, error: 'Pesanan tidak ditemukan' };
  }

  // Ambil pengaturan global toko dari tabel store_settings
  const { data: setting } = await supabase
    .from('store_settings')
    .select('checkout_fulfillment_mode')
    .eq('id', 'default')
    .maybeSingle();

  const globalMode = setting?.checkout_fulfillment_mode || 'hybrid';

  // Tentukan mode efektif pesanan: 'manual' atau 'auto'
  let effectiveMode = options.forceMode || order.fulfillment_mode;
  if (!effectiveMode) {
    if (globalMode === 'manual') {
      effectiveMode = 'manual';
    } else if (globalMode === 'auto') {
      effectiveMode = 'auto';
    } else {
      // Hybrid: COD masuk manual admin, pembayaran online otomatis
      const isCod =
        String(order.payment_method || '').toUpperCase() === 'COD' ||
        order.payment_status === 'cod';
      effectiveMode = isCod ? 'manual' : 'auto';
    }
  }

  const nowIso = new Date().toISOString();
  const existingHistory = Array.isArray(order.tracking_history) ? order.tracking_history : [];

  // JIKA MODE MANUAL: Tahan di antrean ACC Admin & JANGAN terbitkan resi otomatis
  if (effectiveMode === 'manual' && order.approval_status !== 'approved') {
    const pendingLog = {
      step: 0,
      status: 'Menunggu ACC Admin',
      description:
        'Pesanan diterima — Menunggu ACC pengiriman & penerbitan nomor resi manual oleh Admin',
      location: 'Antrean Verifikasi Admin Toko',
      timestamp: nowIso,
      source: 'admin_manual',
    };

    await supabase
      .from('orders')
      .update({
        approval_status: 'pending_approval',
        fulfillment_mode: 'manual',
        order_status: 'Menunggu ACC Admin',
        last_notified_stage: 0,
        tracking_history: [...existingHistory, pendingLog],
      })
      .eq('id', order.id);

    return {
      success: true,
      mode: 'manual',
      pendingApproval: true,
    };
  }

  // JIKA MODE OTOMATIS: Terbitkan resi & jalankan simulasi otomatis
  const trackingNumber = order.tracking_number || generateResiNumber(order.shipping_courier);
  const stage1Title = `Resi Terbit (${trackingNumber}) - Menunggu Penjemputan Kurir`;
  const stage1Location = 'Gudang Pusat Toko Merchandise Marvel, Sukolilo, Surabaya';

  const autoLogs = [
    ...existingHistory,
    {
      step: 1,
      status: 'Diproses',
      description: `Pesanan dikonfirmasi otomatis & nomor resi ${trackingNumber} diterbitkan sistem (${order.shipping_courier})`,
      location: stage1Location,
      timestamp: nowIso,
      source: 'system_auto',
    },
    {
      step: 1,
      status: 'Diproses',
      description: stage1Title,
      location: stage1Location,
      timestamp: nowIso,
      source: 'system_auto',
    },
  ];

  await supabase
    .from('orders')
    .update({
      approval_status: 'approved',
      fulfillment_mode: 'auto',
      tracking_number: trackingNumber,
      order_status: 'Diproses',
      last_notified_stage: 1,
      shipped_at: nowIso,
      tracking_history: autoLogs,
    })
    .eq('id', order.id);

  // Kirim email notifikasi resi terbit jika SMTP aktif
  if (process.env.EMAIL_USER && process.env.EMAIL_PASS && order.user_id) {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('email, full_name')
        .eq('id', order.user_id)
        .maybeSingle();

      let recipientEmail = profile?.email || order.customer_email || null;
      let recipientName = profile?.full_name || 'Pelanggan';

      if (!recipientEmail && process.env.SUPABASE_SERVICE_ROLE_KEY) {
        const { data: authRes } = await supabase.auth.admin.getUserById(order.user_id);
        recipientEmail = authRes?.user?.email || null;
      }

      if (recipientEmail) {
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: process.env.EMAIL_USER.trim(),
            pass: process.env.EMAIL_PASS.trim(),
          },
        });

        await transporter.sendMail({
          from: `"Toko Merchandise Marvel" <${process.env.EMAIL_USER.trim()}>`,
          to: recipientEmail,
          subject: `[Resi Terbit] Pesanan #${order.id.slice(0, 8).toUpperCase()} - ${trackingNumber}`,
          html: `
            <h3>Halo ${recipientName},</h3>
            <p>Nomor resi pengiriman Anda telah terbit: <strong>${trackingNumber}</strong> (${order.shipping_courier}).</p>
          `,
        });
      }
    } catch (mailErr) {
      console.error('Gagal kirim email resi otomatis:', mailErr.message);
    }
  }

  return {
    success: true,
    mode: 'auto',
    trackingNumber,
  };
}