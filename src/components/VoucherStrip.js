'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Ticket, Check, Lock, ArrowRight, X } from 'lucide-react';

function getDiscountHeadline(voucher) {
  const value = Number(
    voucher.discount_amount ?? voucher.discount_value ?? voucher.discount ?? 0
  );
  return `DISKON Rp ${value.toLocaleString('id-ID')}`;
}

export default function VoucherStrip() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [vouchers, setVouchers] = useState([]);
  const [productNames, setProductNames] = useState({});
  const [claimedMap, setClaimedMap] = useState({}); // { [CODE]: { is_used: boolean } }
  const [claimingCode, setClaimingCode] = useState('');
  const [copiedCode, setCopiedCode] = useState('');
  const [showAllModal, setShowAllModal] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      const [voucherRes, prodRes, authRes] = await Promise.all([
        supabase.from('vouchers').select('*'),
        supabase.from('products').select('id, name'),
        supabase.auth.getUser(),
      ]);

      const currentUser = authRes?.data?.user || null;
      setUser(currentUser);

      const prodMap = {};
      (prodRes.data || []).forEach((p) => {
        prodMap[p.id] = p.name;
      });
      setProductNames(prodMap);

      const now = new Date();
      const validVouchers = (voucherRes.data || []).filter((v) => {
        const rawCode = v.code || v.voucher_code;
        if (!rawCode) return false;
        if (v.is_active === false) return false;
        const expiry = v.expires_at || v.valid_until || v.expired_at;
        if (expiry && new Date(expiry) < now) return false;
        return true;
      });
      setVouchers(validVouchers);

      if (currentUser) {
        const [claimsRes, ordersRes] = await Promise.all([
          supabase
            .from('voucher_claims')
            .select('voucher_code, is_used')
            .eq('user_id', currentUser.id),
          supabase
            .from('orders')
            .select('voucher_code, order_status')
            .eq('user_id', currentUser.id)
            .not('voucher_code', 'is', null),
        ]);

        const statusByCode = {};
        (claimsRes.data || []).forEach((c) => {
          const code = String(c.voucher_code || '').trim().toUpperCase();
          if (code) statusByCode[code] = { is_used: Boolean(c.is_used) };
        });

        (ordersRes.data || []).forEach((o) => {
          if (['Dibatalkan', 'Retur Disetujui'].includes(o.order_status)) return;
          const code = String(o.voucher_code || '').trim().toUpperCase();
          if (code) statusByCode[code] = { is_used: true };
        });

        setClaimedMap(statusByCode);
      }
    };

    loadData();
  }, []);

  const copyToClipboard = async (cleanCode) => {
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

    try {
      localStorage.setItem('selected_voucher_code', cleanCode);
    } catch {}

    setCopiedCode(cleanCode);
    setTimeout(() => {
      setCopiedCode((prev) => (prev === cleanCode ? '' : prev));
    }, 2500);
  };

  const handleClaimVoucher = async (voucher) => {
    const cleanCode = String(voucher.code || '').trim().toUpperCase();
    if (!cleanCode) return;

    if (!user) {
      alert(
        'Silakan login terlebih dahulu untuk mengklaim voucher (1 akun hanya memiliki 1 kali kesempatan klaim).'
      );
      router.push('/login');
      return;
    }

    const existingStatus = claimedMap[cleanCode];
    if (existingStatus?.is_used) {
      alert(
        `Voucher ${cleanCode} sudah pernah Anda gunakan. Setiap akun hanya memiliki 1 kali kesempatan.`
      );
      return;
    }

    // Jika sudah diklaim namun belum dipakai checkout, langsung salin ulang kodenya
    if (existingStatus && !existingStatus.is_used) {
      await copyToClipboard(cleanCode);
      return;
    }

    setClaimingCode(cleanCode);
    try {
      const { error } = await supabase.from('voucher_claims').insert([
        {
          user_id: user.id,
          voucher_id: voucher.id || null,
          voucher_code: cleanCode,
          is_used: false,
        },
      ]);

      if (error) {
        if (error.code === '23505') {
          setClaimedMap((prev) => ({ ...prev, [cleanCode]: { is_used: false } }));
          await copyToClipboard(cleanCode);
          return;
        }
        throw new Error(error.message);
      }

      setClaimedMap((prev) => ({ ...prev, [cleanCode]: { is_used: false } }));
      await copyToClipboard(cleanCode);
    } catch (err) {
      alert('Gagal mengklaim voucher: ' + err.message);
    } finally {
      setClaimingCode('');
    }
  };

  if (vouchers.length === 0) return null;

  const visibleVouchers = vouchers.slice(0, 3);

  const renderTicketCard = (voucher, index, isModal = false) => {
    const code = String(voucher.code || '').trim().toUpperCase();
    const targetName = voucher.product_id
      ? productNames[voucher.product_id] || '1 Produk Pilihan'
      : '1 Produk Pilihan';
    const claimState = claimedMap[code];
    const isUsed = Boolean(claimState?.is_used);
    const isClaimed = Boolean(claimState && !claimState.is_used);
    const isCopied = copiedCode === code;
    const isBusy = claimingCode === code;
    const isFeatured =
      voucher.is_featured === true || (!isModal && index === 1 && vouchers.length >= 2);

    return (
      <div
        key={voucher.id || code}
        className={`relative bg-white/95 hover:bg-white border border-stone-200/90 rounded-2xl shadow-2xs transition flex items-stretch justify-between ${
          isModal ? 'w-full' : 'min-w-[275px] flex-1'
        }`}
      >
        {isFeatured && (
          <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-[#9E211F] text-white text-[9px] font-extrabold tracking-wider uppercase px-2.5 py-0.5 rounded-full shadow-xs whitespace-nowrap">
            1X KLAIM • 1 PRODUK
          </span>
        )}

        <div className="px-3.5 py-2.5 flex flex-col justify-center min-w-0">
          <p className="text-xs sm:text-[13px] font-extrabold text-neutral-950 tracking-tight truncate">
            {getDiscountHeadline(voucher)}
          </p>
          <p className="text-[11px] font-semibold text-[#9E211F] mt-0.5 truncate">
            Khusus: {targetName}
          </p>
          <p className="text-[10px] text-stone-500 mt-0.5">
            Maks. 1x klaim/akun • 1 unit
          </p>
        </div>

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

        <div className="px-3 py-2 flex flex-col items-center justify-center gap-1 shrink-0">
          <span className="font-mono text-[11px] font-bold tracking-wider text-neutral-900 bg-stone-100 border border-stone-200/80 px-2.5 py-0.5 rounded-md">
            {code}
          </span>
          <button
            type="button"
            disabled={isUsed || isBusy}
            onClick={() => handleClaimVoucher(voucher)}
            className={`px-3 py-1 rounded-full text-[10px] font-extrabold tracking-wider uppercase flex items-center gap-1 transition ${
              isUsed
                ? 'bg-stone-200 text-stone-500 cursor-not-allowed'
                : isCopied || isClaimed
                ? 'bg-emerald-700 text-white cursor-pointer'
                : 'bg-neutral-950 hover:bg-[#9E211F] text-white cursor-pointer'
            }`}
          >
            {isUsed ? (
              <>
                <Lock className="w-2.5 h-2.5" /> Terpakai
              </>
            ) : isCopied ? (
              <>
                <Check className="w-3 h-3" /> Tersalin
              </>
            ) : isClaimed ? (
              <>
                <Check className="w-3 h-3" /> Diklaim
              </>
            ) : (
              <span>{isBusy ? 'Proses...' : 'Klaim 1x'}</span>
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
        className="relative z-30 max-w-5xl w-full mx-auto px-6 sm:px-16 lg:px-20 -mt-2 mb-5"
      >
        <div className="bg-[#F3F0EA]/85 backdrop-blur-xl border border-white/85 rounded-3xl p-3.5 sm:p-4 shadow-[0_18px_45px_rgba(44,39,33,0.10)] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-[#9E211F] text-white flex items-center justify-center shrink-0">
                <Ticket className="w-3 h-3" />
              </span>
              <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-neutral-900">
                Voucher Promo • 1x Klaim per Akun (Khusus 1 Produk)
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