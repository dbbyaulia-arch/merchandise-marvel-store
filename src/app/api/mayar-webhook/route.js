import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { bookAndGenerateResi } from '@/lib/autoShipping';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export async function POST(request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');

    if (process.env.WEBHOOK_SECRET && token !== process.env.WEBHOOK_SECRET) {
      return NextResponse.json({ error: 'Token webhook tidak valid' }, { status: 401 });
    }

    const payload = await request.json();
    const eventStatus = payload?.data?.status || payload?.status;
    const orderId =
      payload?.data?.extraData?.orderId ||
      payload?.extraData?.orderId ||
      payload?.data?.orderId;

    if (
      orderId &&
      ['SUCCESS', 'PAID', 'SETTLED', 'paid', 'success'].includes(String(eventStatus))
    ) {
      await supabase
        .from('orders')
        .update({
          payment_status: 'paid',
          order_status: 'Diproses',
        })
        .eq('id', orderId);

      // Generate nomor resi otomatis & mulai antrean notifikasi 1 menit
      await bookAndGenerateResi(orderId);
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}