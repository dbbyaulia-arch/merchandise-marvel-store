'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ShieldCheck,
  Lock,
  FileText,
  RotateCcw,
  HelpCircle,
  ChevronDown,
} from 'lucide-react';

const LEGAL_SECTIONS = [
  {
    number: '01',
    icon: ShieldCheck,
    title: 'Keamanan Transaksi & SSL',
    content:
      'Seluruh pertukaran data dilindungi enkripsi HTTPS/SSL 256-bit dan pembayaran diproses melalui mitra Payment Gateway berizin (Mayar) dengan standar keamanan perbankan.',
  },
  {
    number: '02',
    icon: Lock,
    title: 'Kebijakan Privasi',
    content:
      'Data nama, alamat, nomor telepon, dan email hanya digunakan untuk pemrosesan pesanan, pengiriman logistik, serta notifikasi status transaksi. Kami tidak pernah memperjualbelikan data pribadi pelanggan kepada pihak ketiga.',
  },
  {
    number: '03',
    icon: FileText,
    title: 'Syarat & Ketentuan (S&K)',
    content:
      'Pesanan dengan metode pembayaran online diproses segera setelah pembayaran terverifikasi. Pesanan COD wajib dibayarkan tunai kepada kurir saat paket diterima di alamat tujuan.',
  },
  {
    number: '04',
    icon: RotateCcw,
    title: 'Kebijakan Retur (Pengembalian Barang)',
    content:
      'Pembeli dapat mengajukan retur maksimal 3×24 jam setelah status pesanan Selesai apabila barang cacat produksi atau tidak sesuai pesanan melalui menu Riwayat Pesanan dengan melampirkan video unboxing.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Berapa lama pengiriman berlangsung?',
    a: 'Estimasi 1–3 hari kerja untuk pengiriman domestik (Jabodetabek & Pulau Jawa) dan 4–7 hari kerja untuk luar pulau maupun pengiriman internasional.',
  },
  {
    q: 'Bagaimana cara melacak paket saya?',
    a: 'Nomor resi otomatis dikirimkan ke email Anda dan tampil di halaman Pesanan Saya begitu admin memproses pengiriman beserta peta rute pengantaran.',
  },
  {
    q: 'Apakah ukuran pakaian bisa ditukar jika kurang pas?',
    a: 'Penukaran ukuran dapat diajukan dalam 3×24 jam selama label hang-tag masih terpasang utuh, pakaian belum dicuci, dan stok ukuran pengganti masih tersedia.',
  },
  {
    q: 'Bagaimana cara menghubungi Customer Service?',
    a: 'Anda dapat langsung menekan tombol Chat CS (WhatsApp) di beranda toko untuk terhubung dengan tim layanan pelanggan kami setiap hari pukul 09.00 – 21.00 WIB.',
  },
];

export default function LegalPage() {
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  return (
    <main className="min-h-screen bg-transparent text-neutral-900 py-10 px-6 sm:px-20 lg:px-36 pb-20">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Tombol Kembali Minimalis */}
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FAF9F6] hover:bg-neutral-950 hover:text-white text-neutral-800 border border-stone-300/90 text-xs font-semibold tracking-wide transition shadow-2xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Beranda</span>
          </Link>
        </div>

        {/* Kartu Utama Editorial */}
        <article className="bg-[#FAF9F6] border border-stone-300/80 rounded-3xl shadow-[0_12px_32px_rgba(15,23,42,0.06)] overflow-hidden">
          {/* Header Judul Kontras Tinggi */}
          <header className="px-6 sm:px-10 pt-8 pb-7 border-b border-stone-200/90 bg-white/60">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-[0.2em] text-stone-500 mb-2">
              <span className="w-2 h-2 rounded-full bg-orange-500" />
              <span>PUSAT BANTUAN & REGULASI</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-950">
              Informasi Legal, Kebijakan & FAQ
            </h1>
            <p className="mt-2 text-sm text-stone-600 max-w-2xl leading-relaxed">
              Panduan transparansi transaksi, perlindungan privasi data, ketentuan pengembalian produk, serta jawaban atas pertanyaan yang sering diajukan.
            </p>
          </header>

          {/* Bagian 1–4: Pasal Kebijakan */}
          <div className="divide-y divide-stone-200/80 px-6 sm:px-10">
            {LEGAL_SECTIONS.map((item) => {
              const IconComponent = item.icon;
              return (
                <section
                  key={item.number}
                  className="py-6 sm:py-7 flex flex-col sm:flex-row sm:items-start gap-4"
                >
                  <div className="flex items-center gap-2.5 sm:w-20 shrink-0 pt-0.5">
                    <span className="font-mono text-xs font-bold text-orange-600">
                      {item.number}
                    </span>
                    <div className="w-8 h-8 rounded-xl bg-stone-100 border border-stone-200/90 flex items-center justify-center text-neutral-800">
                      <IconComponent className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <h2 className="text-base sm:text-lg font-bold text-neutral-950">
                      {item.title}
                    </h2>
                    <p className="text-sm text-stone-600 leading-relaxed">
                      {item.content}
                    </p>
                  </div>
                </section>
              );
            })}
          </div>

          {/* Bagian 5: FAQ Interaktif */}
          <section className="px-6 sm:px-10 py-8 bg-stone-100/60 border-t border-stone-200/90">
            <div className="flex items-center gap-2.5 mb-5">
              <span className="font-mono text-xs font-bold text-orange-600">05</span>
              <div className="w-8 h-8 rounded-xl bg-white border border-stone-200/90 flex items-center justify-center text-neutral-800">
                <HelpCircle className="w-4 h-4" />
              </div>
              <h2 className="text-base sm:text-lg font-bold text-neutral-950">
                FAQ (Pertanyaan Umum)
              </h2>
            </div>

            <div className="space-y-2.5">
              {FAQ_ITEMS.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={faq.q}
                    className="rounded-2xl bg-[#FAF9F6] border border-stone-200/90 overflow-hidden transition"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-3.5 text-left flex items-center justify-between gap-4 hover:bg-white transition cursor-pointer"
                    >
                      <span className="text-sm font-bold text-neutral-900">
                        {faq.q}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-stone-500 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-orange-500' : ''
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="px-5 pb-4 pt-0.5 text-sm text-stone-600 leading-relaxed border-t border-stone-100">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </article>
      </div>
    </main>
  );
}