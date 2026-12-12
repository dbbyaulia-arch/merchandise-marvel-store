import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

function generateResiCode(courier = 'JNE Reguler') {
  const lower = String(courier).toLowerCase();
  let prefix = 'JNE';
  if (lower.includes('j&t') || lower.includes('jnt')) prefix = 'JT';
  else if (lower.includes('sicepat')) prefix = 'SC';

  const randomDigits = Math.floor(100000000 + Math.random() * 900000000);
  return `${prefix}-${randomDigits}`;
}

export async function POST(request) {
  try {
    const { orderId, mode = 'auto' } = await request.json();

    if (!orderId) {
      return NextResponse.json({ error: 'ID pesanan wajib diisi' }, { status: 400 });
    }

    const { data: order, error } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (error || !order) {
      return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });
    }

    const nowIso = new Date().toISOString();
    const existingHistory = Array.isArray(order.tracking_history) ? order.tracking_history : [];

    // MODE 1: BAYAR MANUAL (BUTUH ACC & PENERBITAN RESI ADMIN)
    if (mode === 'manual') {
      const manualLog = {
        step: 0,
        status: 'Menunggu ACC Admin',
        description:
          'Simulasi pembayaran manual dikirim — Menunggu verifikasi pembayaran & penerbitan resi oleh Admin',
        location: 'Antrean Verifikasi Admin Toko',
        timestamp: nowIso,
        source: 'admin_manual',
      };

      const { data: updatedOrder, error: updateErr } = await supabase
        .from('orders')
        .update({
          payment_status: 'paid',
          approval_status: 'pending_approval',
          fulfillment_mode: 'manual',
          order_status: 'Menunggu ACC Admin',
          last_notified_stage: 0,
          tracking_history: [...existingHistory, manualLog],
        })
        .eq('id', orderId)
        .select('*')
        .single();

      if (updateErr) throw updateErr;

      return NextResponse.json({
        success: true,
        mode: 'manual',
        order: updatedOrder,
      });
    }

    // MODE 2: BAYAR OTOMATIS (LUNAS INSTAN + RESI TERBIT + TIMER 15 DETIK AKTIF)
    const trackingNumber = order.tracking_number || generateResiCode(order.shipping_courier);
    const stage1Title = `Resi Terbit (${trackingNumber}) - Menunggu Penjemputan Kurir`;
    const stage1Location = 'Gudang Pusat Toko Merchandise Marvel, Sukolilo, Surabaya';

    const autoLog = {
      step: 1,
      status: 'Diproses',
      description: stage1Title,
      location: stage1Location,
      timestamp: nowIso,
      source: 'system_auto',
    };

    const { data: updatedOrder, error: updateErr } = await supabase
      .from('orders')
      .update({
        payment_status: 'paid',
        approval_status: 'approved',
        fulfillment_mode: 'auto',
        order_status: 'Diproses',
        tracking_number: trackingNumber,
        last_notified_stage: 1,
        shipped_at: nowIso,
        tracking_history: [...existingHistory, autoLog],
      })
      .eq('id', orderId)
      .select('*')
      .single();

    if (updateErr) throw updateErr;

    // Kirim email notifikasi resi terbit jika SMTP aktif
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      try {
        const { data: profile } = await supabase
          .from('profiles')
          .select('email, full_name')
          .eq('id', order.user_id)
          .maybeSingle();

        let recipientEmail = profile?.email || order.customer_email || null;
        let recipientName = profile?.full_name || 'Pelanggan';

        if (!recipientEmail && process.env.SUPABASE_SERVICE_ROLE_KEY && order.user_id) {
          const { data: authUserRes } = await supabase.auth.admin.getUserById(order.user_id);
          if (authUserRes?.user?.email) {
            recipientEmail = authUserRes.user.email;
            recipientName =
              authUserRes.user.user_metadata?.full_name ||
              authUserRes.user.user_metadata?.name ||
              recipientName;
          }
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
              <p>Pembayaran otomatis untuk pesanan <strong>#${order.id
                .slice(0, 8)
                .toUpperCase()}</strong> telah berhasil dikonfirmasi.</p>
              <ul>
                <li><strong>Status Terbaru:</strong> ${stage1Title}</li>
                <li><strong>Kurir & No. Resi:</strong> ${order.shipping_courier} (${trackingNumber})</li>
              </ul>
            `,
          });
        }
      } catch (mailErr) {
        console.error('Gagal kirim email simulasi bayar otomatis:', mailErr.message);
      }
    }

    return NextResponse.json({
      success: true,
      mode: 'auto',
      order: updatedOrder,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}