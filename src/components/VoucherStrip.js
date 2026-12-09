'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Ticket, Check, Copy, ArrowRight, X } from 'lucide-react';

function formatRupiahShort(amount) {
  const num = Number(amount || 0);
  if (num >= 1000000 && num % 1000000 === 0) {
    return `Rp ${num / 1000000}jt`;
  }
  if (num >= 1000 && num % 1000 === 0) {
    return `Rp ${num / 1000}rb`;
  }
  return `Rp ${num.toLocaleString('id-ID')}`;
}

function getDiscountHeadline(voucher) {
  const type = String(voucher.discount_type || voucher.type || '').toLowerCase();
  const value = Number(
    voucher.discount_value ?? voucher.discount_amount ?? voucher.amount ?? 0
  );

  if (type.includes('shipping') || type.includes('ongkir')) {
    return value > 0
      ? `GRATIS ONGKIR ${formatRupiahShort(value)}`
      : 'GRATIS ONGKIR';
  }
  if (type.includes('percent') || type.includes('persen')) {
    return `DISKON ${value}%`;
  }
  return `DISKON Rp ${value.toLocaleString('id-ID')}`;
}

export default function VoucherStrip() {
  const [vouchers, setVouchers] = useState([]);
  const [copiedCode, setCopiedCode] = useState('');
  const [showAllModal, setShowAllModal] = useState(false);

  useEffect(() => {
    const fetchActiveVouchers = async () => {
      const { data, error } = await supabase
        .from('vouchers')
        .select('*')
        .order('created_at', { ascending: false });

      if (error || !data) return;

      const now = new Date();
      const validVouchers = data.filter((v) => {
        if (v.is_active === false) return false;
        const expiry = v.expires_at || v.valid_until || v.expired_at;
        if (expiry && new Date(expiry) < now) return false;
        if (
          v.usage_limit !== null &&
          v.usage_limit !== undefined &&
          Number(v.used_count || 0) >= Number(v.usage_limit)
        ) {
          return false;
        }
        return true;
      });

      setVouchers(validVouchers);
    };

    fetchActiveVouchers();
  }, []);

  const handleCopyCode = async (code) => {
    if (!code) return;
    const cleanCode = String(code).trim().toUpperCase();

    try {
      await navigator.clipboard.writeText(cleanCode);
    } catch {
      const tempInput = document.createElement('input');
      tempInput.value = cleanCode;
      document.body.appendChild(tempInput);
      tempInput.select();
      document.execCommand('copy');
      document.body.removeChild(tempInput);
    }

    // Simpan ke localStorage agar siap dipakai otomatis saat pembeli masuk ke /checkout
    try {
      localStorage.setItem('selected_voucher_code', cleanCode);
    } catch {}

    setCopiedCode(cleanCode);
    setTimeout(() => {
      setCopiedCode((prev) => (prev === cleanCode ? '' : prev));
    }, 2500);
  };

  // Sembunyikan strip secara otomatis jika belum ada voucher aktif di Admin
  if (vouchers.length === 0) return null;

  const visibleVouchers = vouchers.slice(0, 3);

  const renderTicketCard = (voucher, index, isModal = false) => {
    const code = String(voucher.code || '').trim().toUpperCase();
    const minPurchase = Number(
      voucher.min_purchase ?? voucher.min_order ?? voucher.minimum_purchase ?? 0
    );
    const isCopied = copiedCode === code;
    const isFeatured =
      voucher.is_featured === true || (!isModal && index === 1 && vouchers.length >= 2);

    return (
      <div
        key={voucher.id || code}
        className={`relative bg-white/95 hover:bg-white border border-stone-200/90 rounded-2xl shadow-2xs transition flex items-stretch justify-between ${
          isModal ? 'w-full' : 'min-w-[265px] flex-1'
        }`}
      >
        {isFeatured && (
          <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-[#9E211F] text-white text-[9px] font-extrabold tracking-wider uppercase px-2.5 py-0.5 rounded-full shadow-xs whitespace-nowrap">
            SPESIAL
          </span>
        )}

        {/* Bagian Kiri: Nominal Diskon & Syarat */}
        <div className="px-3.5 py-3 flex flex-col justify-center min-w-0">
          <p className="text-xs sm:text-[13px] font-extrabold text-neutral-950 tracking-tight truncate">
            {getDiscountHeadline(voucher)}
          </p>
          <p className="text-[11px] text-stone-500 mt-0.5 truncate">
            {minPurchase > 0
              ? `Min. Belanja ${formatRupiahShort(minPurchase)}`
              : 'Tanpa Min. Belanja'}
          </p>
        </div>

        {/* Garis Sobek Tiket Vertikal + Takik Atas Bawah */}
        <div className="relative flex items-center">
          <div className="h-[72%] border-l border-dashed border-stone-300" />
          <span
            aria-hidden="true"
            className="w-3.5 h-3.5 rounded-full bg-[#ECE9E3] border border-stone-200/80 absolute -top-2 -left-[7px]"
          />
          <span
            aria-hidden="true"
            className="w-3.5 h-3.5 rounded-full bg-[#ECE9E3] border border-stone-200/80 absolute -bottom-2 -left-[7px]"
          />
        </div>

        {/* Bagian Kanan: Kode Promo & Tombol Salin */}
        <div className="px-3 py-2.5 flex flex-col items-center justify-center gap-1.5 shrink-0">
          <span className="font-mono text-[11px] font-bold tracking-wider text-neutral-900 bg-stone-100 border border-stone-200/80 px-2.5 py-0.5 rounded-md">
            {code}
          </span>
          <button
            type="button"
            onClick={() => handleCopyCode(code)}
            className={`px-3.5 py-1 rounded-full text-[10px] font-extrabold tracking-wider uppercase flex items-center gap-1 transition cursor-pointer ${
              isCopied
                ? 'bg-emerald-700 text-white'
                : 'bg-neutral-950 hover:bg-[#9E211F] text-white'
            }`}
          >
            {isCopied ? (
              <>
                <Check className="w-3 h-3" /> Tersalin
              </>
            ) : (
              <>
                <Copy className="w-2.5 h-2.5" /> Salin
              </>
            )}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      <section
        aria-label="Voucher Promo Aktif"
        className="relative z-20 max-w-5xl mx-auto px-4 sm:px-6 mt-4 mb-6"
      >
        <div className="bg-[#F3F0EA]/80 backdrop-blur-xl border border-white/85 rounded-3xl p-4 sm:p-5 shadow-[0_18px_45px_rgba(44,39,33,0.10)] space-y-3">
          {/* Header Strip */}
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-[#9E211F] text-white flex items-center justify-center shrink-0">
                <Ticket className="w-3 h-3" />
              </span>
              <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-neutral-900">
                Voucher Promo Aktif • Salin Kode untuk Diskon
              </span>
            </div>

            {vouchers.length > 3 && (
              <button
                type="button"
                onClick={() => setShowAllModal(true)}
                className="sm:hidden inline-flex items-center gap-1 text-[11px] font-bold text-neutral-900 hover:text-[#9E211F] transition"
              >
                Lihat Semua ({vouchers.length}) <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Baris Kartu Tiket */}
          <div className="flex items-center gap-3 overflow-x-auto pb-1 pt-1.5 scrollbar-none">
            {visibleVouchers.map((voucher, idx) => renderTicketCard(voucher, idx, false))}

            {vouchers.length > 3 && (
              <button
                type="button"
                onClick={() => setShowAllModal(true)}
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-white/75 hover:bg-white border border-stone-200/90 text-xs font-bold text-neutral-900 hover:text-[#9E211F] whitespace-nowrap shrink-0 transition cursor-pointer"
              >
                <span>Lihat Semua ({vouchers.length})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Modal Daftar Semua Voucher Aktif */}
      {showAllModal && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#F6F4EF] border border-white rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-[#9E211F] text-white flex items-center justify-center">
                  <Ticket className="w-3.5 h-3.5" />
                </span>
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-neutral-950">
                  Semua Voucher Promo ({vouchers.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAllModal(false)}
                className="p-1.5 rounded-full hover:bg-stone-200/80 text-stone-600 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1 pt-1">
              {vouchers.map((voucher, idx) => renderTicketCard(voucher, idx, true))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}