import { NextResponse } from 'next/server';
import { sendOrderEmail } from '@/lib/mailer';

export async function POST(request) {
  try {
    const body = await request.json();
    await sendOrderEmail(body);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Gagal kirim email:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}