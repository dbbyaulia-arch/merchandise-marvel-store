'use client';
import { Suspense } from 'react';
import { usePathname } from 'next/navigation';
import { MessageCircle } from 'lucide-react';

function FloatingWhatsAppCSContent() {
  const pathname = usePathname();

  // Sembunyikan di halaman panel admin agar tidak menutupi tombol aksi tabel admin
  if (pathname?.startsWith('/admin')) return null;

  // Ganti nomor di bawah dengan nomor WhatsApp CS / Admin Anda (format 628...)
  const csNumber = (process.env.NEXT_PUBLIC_CS_WHATSAPP || '6281234567890').replace(/\D/g, '');
  const defaultMessage = encodeURIComponent(
    'Halo Customer Service TokoKita, saya ingin bertanya mengenai produk / pesanan saya.'
  );

  return (
    <a
      href={`https://wa.me/${csNumber}?text=${defaultMessage}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat Customer Service via WhatsApp"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-xs font-semibold text-white shadow-lg transition hover:bg-emerald-700 hover:scale-105 active:scale-95"
    >
      <MessageCircle className="h-5 w-5 shrink-0" />
      <span>Chat CS (WhatsApp)</span>
    </a>
  );
}

export default function FloatingWhatsAppCS() {
  return (
    <Suspense fallback={null}>
      <FloatingWhatsAppCSContent />
    </Suspense>
  );
}