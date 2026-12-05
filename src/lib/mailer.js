import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export async function sendOrderEmail({
  to,
  customerName,
  orderId,
  statusTitle,
  message,
  courier,
  trackingNumber,
  totalAmount,
}) {
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 24px;">
      <h2 style="color: #111827; margin-top: 0;">${statusTitle}</h2>
      <p style="color: #374151;">Halo <strong>${customerName}</strong>,</p>
      <p style="color: #374151; line-height: 1.6;">${message}</p>
      
      <div style="background-color: #f9fafb; padding: 16px; border-radius: 6px; margin: 20px 0;">
        <p style="margin: 4px 0;"><strong>ID Pesanan:</strong> #${orderId}</p>
        ${totalAmount ? `<p style="margin: 4px 0;"><strong>Total Tagihan:</strong> Rp ${Number(totalAmount).toLocaleString('id-ID')}</p>` : ''}
        ${courier ? `<p style="margin: 4px 0;"><strong>Kurir Pengiriman:</strong> ${courier}</p>` : ''}
        ${trackingNumber ? `<p style="margin: 4px 0;"><strong>Nomor Resi:</strong> <span style="background: #dbeafe; color: #1e40af; padding: 2px 8px; border-radius: 4px; font-weight: bold;">${trackingNumber}</span></p>` : ''}
      </div>

      <p style="color: #6b7280; font-size: 13px; margin-bottom: 0;">Terima kasih telah berbelanja di toko kami.</p>
    </div>
  `;

  await transporter.sendMail({
    from: `"Toko Online Anda" <${process.env.EMAIL_USER}>`,
    to,
    subject: `${statusTitle} - Pesanan #${orderId}`,
    html: htmlContent,
  });
}