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

async function sendStageEmail(order, subject, statusTitle, location, trackingNumber) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS || !order.user_id) return;

  try {
    const { data: profile } = await supabase
      .from('profiles')
      .select('email, full_name')
      .eq('id', order.user_id)
      .maybeSingle();

    let recipientEmail = profile?.email || order.customer_email || null;
    let recipientName = profile?.full_name || 'Pelanggan';

    if (!recipientEmail && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const { data: authUserRes } = await supabase.auth.admin.getUserById(order.user_id);
      recipientEmail = authUserRes?.user?.email || null;
    }

    if (!recipientEmail) return;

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
      subject,
      html: `
        <h3>Halo ${recipientName},</h3>
        <p>Pembaruan status pengiriman untuk pesanan <strong>#${order.id
          .slice(0, 8)
          .toUpperCase()}</strong>:</p>
        <ul>
          <li><strong>Status Terbaru:</strong> ${statusTitle}</li>
          <li><strong>Lokasi:</strong> ${location}</li>
          <li><strong>Kurir & No. Resi:</strong> ${order.shipping_courier} (${
        trackingNumber || '-'
      })</li>
        </ul>
      `,
    });
  } catch (err) {
    console.error('Gagal kirim email tracking:', err.message);
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { orderId, action } = body;

    if (!orderId || !action) {
      return NextResponse.json({ error: 'orderId dan action wajib diisi' }, { status: 400 });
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

    // 1. KEMBALIKAN KE ANTREAN ACC MANUAL ADMIN
    if (action === 'reset_to_pending') {
      const { data: updated, error: upErr } = await supabase
        .from('orders')
        .update({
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
        })
        .eq('id', orderId)
        .select('*')
        .single();

      if (upErr) throw upErr;
      return NextResponse.json({ order: updated });
    }

    // 2. SAKELAR UBAH MODE: MANUAL <-> OTOMATIS
    if (action === 'toggle_mode') {
      const nextMode = body.targetMode === 'manual' ? 'manual' : 'auto';
      const { data: updated, error: upErr } = await supabase
        .from('orders')
        .update({
          fulfillment_mode: nextMode,
          shipped_at: nowIso,
        })
        .eq('id', orderId)
        .select('*')
        .single();

      if (upErr) throw upErr;
      return NextResponse.json({ order: updated });
    }

    // 3. ACC PENGIRIMAN MANUAL DARI ADMIN + GENERATE / INPUT RESI
    if (action === 'approve') {
      const manualResi = String(body.customTrackingNumber || '').trim().toUpperCase();
      const finalResi =
        manualResi || order.tracking_number || generateResiCode(order.shipping_courier);
      const nextMode = body.keepManualMode ? 'manual' : 'auto';
      const stageInfo = getStageDetails(1, order, finalResi);

      const logEntry = {
        step: 1,
        status: 'Diproses',
        description: `Pengiriman di-ACC Admin & nomor resi ${finalResi} diterbitkan (${
          nextMode === 'manual' ? 'Kontrol Manual Hub' : 'Lanjut Otomatis 15 dtk'
        })`,
        location: stageInfo.location,
        timestamp: nowIso,
        source: 'admin_manual',
      };

      const { data: updated, error: upErr } = await supabase
        .from('orders')
        .update({
          approval_status: 'approved',
          fulfillment_mode: nextMode,
          tracking_number: finalResi,
          order_status: 'Diproses',
          last_notified_stage: 1,
          shipped_at: nowIso,
          tracking_history: [...existingHistory, logEntry],
        })
        .eq('id', orderId)
        .select('*')
        .single();

      if (upErr) throw upErr;

      await sendStageEmail(
        order,
        `[Pesanan Di-ACC & Resi Terbit] #${order.id.slice(0, 8).toUpperCase()} - ${finalResi}`,
        stageInfo.title,
        stageInfo.location,
        finalResi
      );

      return NextResponse.json({ order: updated });
    }

    // 4. TOLAK PENGIRIMAN
    if (action === 'reject') {
      const { data: updated, error: upErr } = await supabase
        .from('orders')
        .update({
          approval_status: 'rejected',
          order_status: 'Dibatalkan',
        })
        .eq('id', orderId)
        .select('*')
        .single();

      if (upErr) throw upErr;
      return NextResponse.json({ order: updated });
    }

    // 5. UPDATE TAHAP HUB SECARA MANUAL OLEH ADMIN
    if (action === 'manual_stage') {
      const stageNum = Math.min(5, Math.max(1, Number(body.stageNumber || 1)));
      const inputResi = String(body.customTrackingNumber || '').trim().toUpperCase();
      const finalResi =
        inputResi || order.tracking_number || generateResiCode(order.shipping_courier);
      const stageInfo = getStageDetails(stageNum, order, finalResi);

      const logEntry = {
        step: stageNum,
        status: stageInfo.status,
        description: stageInfo.title,
        location: stageInfo.location,
        timestamp: nowIso,
        source: 'admin_manual',
      };

      const { data: updated, error: upErr } = await supabase
        .from('orders')
        .update({
          approval_status: 'approved',
          fulfillment_mode: 'manual',
          tracking_number: finalResi,
          order_status: stageInfo.status,
          last_notified_stage: stageNum,
          shipped_at: nowIso,
          tracking_history: [...existingHistory, logEntry],
        })
        .eq('id', orderId)
        .select('*')
        .single();

      if (upErr) throw upErr;

      await sendStageEmail(
        order,
        `[Update Hub] ${stageInfo.title} (#${order.id.slice(0, 8).toUpperCase()})`,
        stageInfo.title,
        stageInfo.location,
        finalResi
      );

      return NextResponse.json({ order: updated });
    }

    // 6. MAJUKAN 1 TAHAP OTOMATIS ON-DEMAND
    if (action === 'auto_check') {
      const currentStage = Number(order.last_notified_stage || 0);
      if (currentStage >= 5) {
        return NextResponse.json({
          unchanged: true,
          message: 'Pesanan sudah mencapai tahap akhir (Terkirim / Selesai).',
          order,
        });
      }

      const nextStage = currentStage + 1;
      const finalResi = order.tracking_number || generateResiCode(order.shipping_courier);
      const stageInfo = getStageDetails(nextStage, order, finalResi);

      const logEntry = {
        step: nextStage,
        status: stageInfo.status,
        description: stageInfo.title,
        location: stageInfo.location,
        timestamp: nowIso,
        source: 'system_auto',
      };

      const { data: updated, error: upErr } = await supabase
        .from('orders')
        .update({
          approval_status: 'approved',
          tracking_number: finalResi,
          order_status: stageInfo.status,
          last_notified_stage: nextStage,
          shipped_at: nowIso,
          tracking_history: [...existingHistory, logEntry],
        })
        .eq('id', orderId)
        .select('*')
        .single();

      if (upErr) throw upErr;

      await sendStageEmail(
        order,
        `[Update Kurir] ${stageInfo.title} (#${order.id.slice(0, 8).toUpperCase()})`,
        stageInfo.title,
        stageInfo.location,
        finalResi
      );

      return NextResponse.json({ order: updated });
    }

    return NextResponse.json({ error: 'Aksi tidak dikenal' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}