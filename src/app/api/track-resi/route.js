import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';
import { bookAndGenerateResi } from '@/lib/autoShipping';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const COURIER_MAP = {
  'JNE Reguler': { code: 'jne', trackingUrl: 'https://www.jne.co.id/id/tracking/trace' },
  'J&T Express': { code: 'jnt', trackingUrl: 'https://jet.co.id/track' },
  'SiCepat': { code: 'sicepat', trackingUrl: 'https://www.sicepat.com/checkAwb' },
};

function getOfficialTrackingUrl(courier = '', resi = '') {
  const lower = courier.toLowerCase();
  if (lower.includes('j&t') || lower.includes('jnt')) {
    return `https://jet.co.id/track?billcode=${encodeURIComponent(resi)}`;
  }
  if (lower.includes('sicepat')) {
    return `https://www.sicepat.com/checkAwb?awb=${encodeURIComponent(resi)}`;
  }
  return COURIER_MAP[courier]?.trackingUrl || 'https://www.jne.co.id/id/tracking/trace';
}

function parseUtcDate(input) {
  if (!input) return new Date();
  if (input instanceof Date) return input;
  const raw = String(input).trim();
  const hasTz = /([zZ]|[+-]\d{2}:?\d{2})$/.test(raw);
  return new Date(hasTz ? raw : raw.replace(' ', 'T') + 'Z');
}

function formatTime(dateInput) {
  const dateObj = parseUtcDate(dateInput);

  const tanggal = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(dateObj);

  const jam = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
    .format(dateObj)
    .replace(/:/g, '.');

  return `${tanggal}, ${jam} WIB`;
}

export async function POST(request) {
  try {
    const { orderId } = await request.json();
    if (!orderId) {
      return NextResponse.json({ error: 'ID pesanan wajib diisi' }, { status: 400 });
    }

    let { data: order, error } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (error || !order) {
      return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });
    }

    if (order.approval_status === 'pending_approval' || order.approval_status === 'rejected') {
      return NextResponse.json(
        {
          error:
            order.approval_status === 'pending_approval'
              ? 'Pesanan masih menunggu persetujuan dan penerbitan resi dari Admin.'
              : 'Pesanan telah ditolak atau dibatalkan.',
        },
        { status: 400 }
      );
    }

    const isManualMode = order.fulfillment_mode === 'manual';

    // Terbitkan resi otomatis HANYA jika pesanan dalam mode Otomatis
    if (
      !isManualMode &&
      (order.payment_status === 'paid' || order.payment_status === 'cod') &&
      !order.tracking_number
    ) {
      await bookAndGenerateResi(order.id);
      const { data: refreshed } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single();
      if (refreshed) order = refreshed;
    }

    const originCoords = {
      lat: -7.282356,
      lng: 112.794925,
      label: 'Gudang Pusat Toko Merchandise Marvel (Surabaya)',
    };

    const destCoords = {
      lat: Number(order.shipping_lat || -7.2575),
      lng: Number(order.shipping_lng || 112.7521),
      label: order.shipping_address || 'Alamat Tujuan Pembeli',
    };

    const isPaidOrCod = order.payment_status === 'paid' || order.payment_status === 'cod';
    const isAlreadyFinished = ['Selesai', 'Retur', 'Retur Disetujui', 'Dibatalkan'].includes(
      order.order_status
    );

    let anchorTime = parseUtcDate(order.shipped_at || order.created_at);
    const now = new Date();
    const rawLastNotified = order.last_notified_stage;
    const lastNotified =
      rawLastNotified === null || rawLastNotified === undefined ? 0 : Number(rawLastNotified);

    let currentStage = isAlreadyFinished ? 5 : lastNotified;

    if (isPaidOrCod && !isAlreadyFinished && lastNotified >= 5) {
      await supabase
        .from('orders')
        .update({ order_status: 'Selesai' })
        .eq('id', order.id);
      order.order_status = 'Selesai';
      currentStage = 5;
    }

    const stageTitles = {
      1: `Resi Terbit (${order.tracking_number || '-'}) - Menunggu Penjemputan Kurir`,
      2: `Barang Diambil oleh Kurir ${order.shipping_courier}`,
      3: `Paket Tiba & Transit di Pusat Sortir (Hub Gateway Surabaya)`,
      4: `Kurir Sedang Menuju Alamat Tujuan Anda`,
      5: `Paket Telah Tiba & Diterima di Tujuan`,
    };

    const stageLocations = {
      1: 'Gudang Pusat Toko Merchandise Marvel, Sukolilo, Surabaya',
      2: 'Gerai Pick-up Ekspedisi Surabaya Timur',
      3: 'Hub Sortir Utama Surabaya',
      4: order.shipping_address || 'Area Pengantaran Tujuan',
      5: order.shipping_address || 'Alamat Penerima',
    };

    // Progres otomatis 15 detik HANYA dijalankan jika mode pesanan adalah Otomatis (bukan Manual)
    const secondsSinceLastStep = (now.getTime() - anchorTime.getTime()) / 1000;

    if (
      !isManualMode &&
      isPaidOrCod &&
      !isAlreadyFinished &&
      lastNotified < 5 &&
      secondsSinceLastStep >= 15
    ) {
      const nextStage = lastNotified + 1;
      const nowIso = now.toISOString();
      const existingHistory = Array.isArray(order.tracking_history)
        ? order.tracking_history
        : [];

      const newHistoryEntry = {
        step: nextStage,
        status: nextStage === 5 ? 'Selesai' : 'Dikirim',
        description: stageTitles[nextStage],
        location: stageLocations[nextStage],
        timestamp: nowIso,
        source: 'system_auto',
      };

      const updatePayload = {
        last_notified_stage: nextStage,
        shipped_at: nowIso,
        tracking_history: [...existingHistory, newHistoryEntry],
      };

      if (nextStage === 5 && ['Diproses', 'Dikirim'].includes(order.order_status)) {
        updatePayload.order_status = 'Selesai';
      } else if (nextStage >= 1 && nextStage < 5 && order.order_status === 'Diproses') {
        updatePayload.order_status = 'Dikirim';
      }

      let lockQuery = supabase
        .from('orders')
        .update(updatePayload)
        .eq('id', order.id);

      if (rawLastNotified === null || rawLastNotified === undefined) {
        lockQuery = lockQuery.is('last_notified_stage', null);
      } else {
        lockQuery = lockQuery.eq('last_notified_stage', lastNotified);
      }

      const { data: lockedRows } = await lockQuery.select('id');

      if (lockedRows && lockedRows.length > 0) {
        currentStage = nextStage;
        anchorTime = now;
        if (updatePayload.order_status) {
          order.order_status = updatePayload.order_status;
        }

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

        if (recipientEmail && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
          try {
            const transporter = nodemailer.createTransport({
              service: 'gmail',
              auth: {
                user: process.env.EMAIL_USER.trim(),
                pass: process.env.EMAIL_PASS.trim(),
              },
            });

            const emailSubject =
              nextStage === 1
                ? `[Resi Terbit] Pesanan #${order.id.slice(0, 8).toUpperCase()} - ${order.tracking_number}`
                : `[Update Kurir] ${stageTitles[nextStage]} (#${order.id.slice(0, 8).toUpperCase()})`;

            await transporter.sendMail({
              from: `"Toko Merchandise Marvel" <${process.env.EMAIL_USER.trim()}>`,
              to: recipientEmail,
              subject: emailSubject,
              html: `
                <h3>Halo ${recipientName},</h3>
                <p>Terdapat pembaruan status pengiriman untuk pesanan <strong>#${order.id
                  .slice(0, 8)
                  .toUpperCase()}</strong>:</p>
                <ul>
                  <li><strong>Status Terbaru:</strong> ${stageTitles[nextStage]}</li>
                  <li><strong>Lokasi:</strong> ${stageLocations[nextStage]}</li>
                  <li><strong>Kurir & No. Resi:</strong> ${order.shipping_courier} (${
                order.tracking_number
              })</li>
                  <li><strong>Waktu Pembaruan:</strong> ${formatTime(now)}</li>
                </ul>
              `,
            });
          } catch (mailErr) {
            console.error('Gagal mengirim email update kurir:', mailErr.message);
          }
        }
      }
    }

    const progressRatio =
      currentStage <= 1
        ? 0.05
        : currentStage === 2
        ? 0.3
        : currentStage === 3
        ? 0.6
        : currentStage === 4
        ? 0.85
        : 1.0;

    const currentCoords = {
      lat: originCoords.lat + (destCoords.lat - originCoords.lat) * progressRatio,
      lng: originCoords.lng + (destCoords.lng - originCoords.lng) * progressRatio,
      label:
        currentStage >= 1
          ? stageTitles[currentStage]
          : isPaidOrCod
          ? `Resi Terbit (${order.tracking_number || '-'}) - Menunggu Penjemputan Kurir`
          : 'Menunggu Pembayaran',
    };

    const t0 = parseUtcDate(order.created_at);
    const savedLogs = Array.isArray(order.tracking_history) ? order.tracking_history : [];
    const getStageTime = (stageNum) => {
      const matchedLog = [...savedLogs].reverse().find((item) => Number(item.step) === stageNum);
      if (matchedLog?.timestamp) return parseUtcDate(matchedLog.timestamp);
      return new Date(anchorTime.getTime() + (stageNum - currentStage) * 15000);
    };

    const history = [
      {
        title: 'Pesanan Dibuat',
        location: `Metode: ${order.payment_method}`,
        time: formatTime(t0),
        done: true,
      },
      ...[1, 2, 3, 4, 5].map((stageNum) => {
        const stTime = getStageTime(stageNum);
        const isDone = currentStage >= stageNum;
        return {
          title: stageTitles[stageNum],
          location: stageLocations[stageNum],
          time: !isPaidOrCod
            ? 'Menunggu Pembayaran'
            : isDone
            ? formatTime(stTime)
            : isManualMode
            ? 'Menunggu Pembaruan Hub Admin'
            : `Estimasi ${formatTime(stTime)}`,
          done: isDone,
        };
      }),
    ];

    return NextResponse.json({
      source: isManualMode ? 'admin_manual_tracking' : 'system_tracking_15sec',
      fulfillmentMode: order.fulfillment_mode || 'auto',
      courier: order.shipping_courier,
      trackingNumber: order.tracking_number || '-',
      officialUrl: getOfficialTrackingUrl(order.shipping_courier, order.tracking_number),
      currentStatus: currentStage === 5 ? 'Selesai' : order.order_status,
      mapData: {
        origin: originCoords,
        current: currentCoords,
        destination: destCoords,
      },
      history,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}