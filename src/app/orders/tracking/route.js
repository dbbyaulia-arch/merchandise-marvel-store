import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';
import {
  generateTrackingNumber,
  computeNextAutoCheckpoint,
} from '@/utils/shippingSimulator';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function sendStatusEmail({ order, subject, headline, note }) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS || !order?.user_id) return;

  try {
    const { data: profile } = await supabase
      .from('profiles')
      .select('email, full_name')
      .eq('id', order.user_id)
      .maybeSingle();

    if (!profile?.email) return;

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    await transporter.sendMail({
      from: `"Toko Merchandise Marvel" <${process.env.EMAIL_USER}>`,
      to: profile.email,
      subject,
      html: `
        <h3>Halo ${profile.full_name || 'Pelanggan'},</h3>
        <p>${headline}</p>
        <ul>
          <li><strong>ID Pesanan:</strong> #${order.id.slice(0, 8).toUpperCase()}</li>
          <li><strong>Status Terbaru:</strong> ${order.order_status}</li>
          <li><strong>Kurir:</strong> ${order.shipping_courier || '-'}</li>
          <li><strong>Nomor Resi:</strong> ${order.tracking_number || '-'}</li>
        </ul>
        ${note ? `<p><em>Catatan: ${note}</em></p>` : ''}
      `,
    });
  } catch (err) {
    console.error('Gagal mengirim email update resi:', err.message);
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      orderId,
      action, // 'approve' | 'reject' | 'manual_status' | 'auto_check'
      newStatus,
      customTrackingNumber,
      adminNote,
    } = body;

    if (!orderId || !action) {
      return NextResponse.json(
        { error: 'Parameter orderId dan action wajib diisi.' },
        { status: 400 }
      );
    }

    const { data: order, error: fetchErr } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (fetchErr || !order) {
      return NextResponse.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 });
    }

    const nowIso = new Date().toISOString();
    const existingHistory = Array.isArray(order.tracking_history)
      ? order.tracking_history
      : [];

    // 1. ADMIN MENYETUJUI PESANAN JALUR MANUAL
    if (action === 'approve') {
      const finalTracking =
        customTrackingNumber && customTrackingNumber.trim() !== ''
          ? customTrackingNumber.trim().toUpperCase()
          : order.tracking_number || generateTrackingNumber(order.shipping_courier);

      const newEntry = {
        status: 'Dikirim',
        description:
          adminNote?.trim() ||
          `Disetujui Admin — Nomor resi ${finalTracking} diterbitkan dan paket diserahkan ke ${order.shipping_courier}`,
        location: 'Admin Fulfillment Center',
        timestamp: nowIso,
        source: 'admin_manual',
      };

      const { data: updated, error: upErr } = await supabase
        .from('orders')
        .update({
          approval_status: 'approved',
          order_status: 'Dikirim',
          tracking_number: finalTracking,
          shipped_at: order.shipped_at || nowIso,
          tracking_history: [...existingHistory, newEntry],
        })
        .eq('id', orderId)
        .select()
        .single();

      if (upErr) throw new Error(upErr.message);

      await sendStatusEmail({
        order: updated,
        subject: `Pesanan Disetujui & Resi Terbit (${finalTracking}) - #${order.id
          .slice(0, 8)
          .toUpperCase()}`,
        headline: `Pesanan Anda telah disetujui oleh Admin dan nomor resi pengiriman telah diterbitkan.`,
        note: adminNote,
      });

      return NextResponse.json({ success: true, order: updated });
    }

    // 2. ADMIN MENOLAK PESANAN JALUR MANUAL
    if (action === 'reject') {
      const reason = adminNote?.trim() || 'Pesanan ditolak oleh Admin.';
      const newEntry = {
        status: 'Dibatalkan',
        description: `Ditolak Admin — ${reason}`,
        location: 'Admin Fulfillment Center',
        timestamp: nowIso,
        source: 'admin_manual',
      };

      const { data: updated, error: upErr } = await supabase
        .from('orders')
        .update({
          approval_status: 'rejected',
          order_status: 'Dibatalkan',
          tracking_history: [...existingHistory, newEntry],
        })
        .eq('id', orderId)
        .select()
        .single();

      if (upErr) throw new Error(upErr.message);

      await sendStatusEmail({
        order: updated,
        subject: `Pesanan Dibatalkan #${order.id.slice(0, 8).toUpperCase()}`,
        headline: 'Mohon maaf, pesanan Anda tidak dapat diproses oleh Admin.',
        note: reason,
      });

      return NextResponse.json({ success: true, order: updated });
    }

    // 3. ADMIN MENGUBAH STATUS / RESI SECARA MANUAL (OVERRIDE)
    if (action === 'manual_status') {
      const nextStatus = newStatus || order.order_status;
      const nextTracking =
        customTrackingNumber !== undefined && customTrackingNumber.trim() !== ''
          ? customTrackingNumber.trim().toUpperCase()
          : order.tracking_number ||
            (nextStatus === 'Dikirim'
              ? generateTrackingNumber(order.shipping_courier)
              : null);

      const newEntry = {
        status: nextStatus,
        description:
          adminNote?.trim() ||
          `Status diperbarui manual oleh Admin menjadi "${nextStatus}"${
            nextTracking ? ` (Resi: ${nextTracking})` : ''
          }`,
        location: 'Update Manual Admin',
        timestamp: nowIso,
        source: 'admin_manual',
      };

      const { data: updated, error: upErr } = await supabase
        .from('orders')
        .update({
          approval_status:
            nextStatus === 'Dibatalkan'
              ? 'rejected'
              : order.approval_status === 'pending_approval'
              ? 'approved'
              : order.approval_status,
          order_status: nextStatus,
          tracking_number: nextTracking,
          shipped_at:
            nextStatus === 'Dikirim' && !order.shipped_at ? nowIso : order.shipped_at,
          tracking_history: [...existingHistory, newEntry],
        })
        .eq('id', orderId)
        .select()
        .single();

      if (upErr) throw new Error(upErr.message);

      await sendStatusEmail({
        order: updated,
        subject: `Update Pengiriman: ${nextStatus} (#${order.id.slice(0, 8).toUpperCase()})`,
        headline: `Status pengiriman pesanan Anda telah diperbarui menjadi <strong>${nextStatus}</strong>.`,
        note: adminNote,
      });

      return NextResponse.json({ success: true, order: updated });
    }

    // 4. CEK RESI OTOMATIS (MENARIK PROGRES CHECKPOINT KURIR BERIKUTNYA)
    if (action === 'auto_check') {
      const autoResult = computeNextAutoCheckpoint(order, true);

      if (!autoResult) {
        return NextResponse.json({
          success: true,
          unchanged: true,
          message:
            order.approval_status === 'pending_approval'
              ? 'Pesanan masih menunggu persetujuan Admin sebelum resi dapat dilacak.'
              : `Status sudah final atau dijeda (${order.order_status}).`,
          order,
        });
      }

      const { data: updated, error: upErr } = await supabase
        .from('orders')
        .update({
          order_status: autoResult.nextOrderStatus,
          tracking_history: autoResult.updatedHistory,
        })
        .eq('id', orderId)
        .select()
        .single();

      if (upErr) throw new Error(upErr.message);

      if (autoResult.nextOrderStatus === 'Terkirim') {
        await sendStatusEmail({
          order: updated,
          subject: `Paket Telah Tiba (#${order.id.slice(0, 8).toUpperCase()})`,
          headline: `Paket Anda dengan resi <strong>${updated.tracking_number}</strong> telah tiba di alamat tujuan.`,
        });
      }

      return NextResponse.json({
        success: true,
        order: updated,
        latestCheckpoint: autoResult.newEntry,
      });
    }

    return NextResponse.json({ error: 'Aksi tidak dikenali.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}