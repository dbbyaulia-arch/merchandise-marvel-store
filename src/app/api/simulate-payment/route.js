import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const { orderId } = await request.json();
    if (!orderId) {
      return NextResponse.json({ error: 'ID pesanan tidak ditemukan' }, { status: 400 });
    }

    const origin = new URL(request.url).origin;
    const secret = process.env.WEBHOOK_SECRET || '';
    const webhookUrl = `${origin}/api/mayar-webhook?token=${encodeURIComponent(secret)}`;

    const webhookRes = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'SUCCESS',
        extraData: { orderId },
      }),
    });

    const data = await webhookRes.json();
    if (!webhookRes.ok) {
      return NextResponse.json(
        { error: data.error || 'Gagal menjalankan simulasi webhook' },
        { status: webhookRes.status }
      );
    }

    return NextResponse.json({ success: true, webhook: data });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}