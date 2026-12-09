'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Truck,
  Sparkles,
  AlertCircle,
} from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    setGoogleLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/`,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });
      if (error) throw error;
    } catch (err) {
      setErrorMsg(err.message || 'Gagal menghubungkan ke akun Google.');
      setGoogleLoading(false);
    }
  };

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) throw error;

      const user = data?.user;
      if (user) {
        const { data: profileById } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .maybeSingle();

        let resolvedRole = profileById?.role;

        if (!resolvedRole && user.email) {
          const { data: profileByEmail } = await supabase
            .from('profiles')
            .select('role')
            .ilike('email', user.email.trim())
            .maybeSingle();
          resolvedRole = profileByEmail?.role;
        }

        if (resolvedRole?.trim().toLowerCase() === 'admin') {
          router.replace('/admin');
          router.refresh();
          return;
        }
      }

      router.replace('/');
      router.refresh();
    } catch (err) {
      const message =
        err.message === 'Invalid login credentials'
          ? 'Email atau kata sandi tidak sesuai. Silakan periksa kembali.'
          : err.message || 'Terjadi kesalahan saat masuk ke akun.';
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-[calc(100vh-76px)] bg-[#F2F0EC] text-neutral-950 flex items-center justify-center px-4 py-10 sm:px-6"
      style={{
        backgroundImage: 'radial-gradient(#d6d1c7 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    >
      <div className="w-full max-w-4xl bg-[#FAF9F6] border border-stone-200/90 rounded-3xl shadow-[0_24px_60px_rgba(23,23,23,0.08)] overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* PANEL KIRI: IDENTITAS SHOWROOM & KEUNGGULAN */}
        <div className="md:col-span-5 bg-[#171717] text-[#FAF9F6] p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          {/* Aksen Garis Merah Marvel di Atas */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#9E211F]" />

          <div className="space-y-6 relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold tracking-wider uppercase text-stone-200">
              <span className="w-2 h-2 rounded-full bg-[#C93B38]" />
              <span>Official Showroom</span>
            </div>

            <div className="space-y-2.5">
              <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight leading-snug text-white">
                Koleksi Eksklusif dalam Galeri Virtual.
              </h2>
              <p className="text-xs sm:text-sm text-stone-400 leading-relaxed">
                Masuk untuk menyimpan item favorit di rak pribadi, menggunakan voucher promo, dan memantau pengiriman pesanan Anda.
              </p>
            </div>
          </div>

          <div className="space-y-3.5 pt-8 mt-8 border-t border-white/10 relative z-10 text-xs text-stone-300">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center shrink-0 text-white">
                <Sparkles className="w-4 h-4" />
              </div>
              <span>Katalog apparel &amp; koleksi Marvel terkurasi</span>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center shrink-0 text-white">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <span>Pembayaran instan QRIS, E-Wallet &amp; COD</span>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center shrink-0 text-white">
                <Truck className="w-4 h-4" />
              </div>
              <span>Pelacakan resi kurir secara real-time</span>
            </div>
          </div>
        </div>

        {/* PANEL KANAN: FORMULIR LOGIN */}
        <div className="md:col-span-7 p-8 sm:p-10 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto space-y-6">
            <div className="space-y-1.5">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#9E211F]">
                Merchandise Marvel Store
              </p>
              <h1 className="text-2xl font-extrabold text-neutral-950 tracking-tight">
                Masuk ke Akun
              </h1>
              <p className="text-xs text-stone-500">
                Masuk instan dengan Google atau gunakan email yang terdaftar.
              </p>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Tombol Google */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={googleLoading || loading}
              className="w-full flex items-center justify-center gap-3 bg-white hover:bg-stone-100 active:scale-[0.99] text-neutral-950 border border-stone-300 rounded-xl py-3 px-4 text-sm font-semibold shadow-2xs transition disabled:opacity-60 cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>
                {googleLoading ? 'Menghubungkan ke Google...' : 'Lanjutkan dengan Google'}
              </span>
            </button>

            {/* Pemisah */}
            <div className="relative flex items-center justify-center">
              <div className="border-t border-stone-200 w-full" />
              <span className="bg-[#FAF9F6] px-3 text-[11px] font-medium text-stone-400 uppercase tracking-wider shrink-0">
                atau gunakan email
              </span>
              <div className="border-t border-stone-200 w-full" />
            </div>

            {/* Form Email & Password */}
            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-bold text-neutral-800 mb-1.5"
                >
                  Alamat Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="nama@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-white border border-stone-300 rounded-xl pl-10 pr-4 py-2.5 text-sm font-medium text-neutral-950 placeholder:text-stone-400 focus:outline-none focus:border-neutral-950 focus:ring-2 focus:ring-neutral-950/10 transition"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-bold text-neutral-800"
                  >
                    Kata Sandi
                  </label>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="Masukkan kata sandi"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-white border border-stone-300 rounded-xl pl-10 pr-11 py-2.5 text-sm font-medium text-neutral-950 placeholder:text-stone-400 focus:outline-none focus:border-neutral-950 focus:ring-2 focus:ring-neutral-950/10 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-neutral-900 transition"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || googleLoading}
                className="w-full bg-neutral-950 hover:bg-neutral-800 active:scale-[0.99] disabled:bg-stone-400 text-white font-semibold text-sm py-3 px-4 rounded-xl shadow-sm flex items-center justify-center gap-2 transition cursor-pointer mt-2"
              >
                <span>{loading ? 'Memproses...' : 'Masuk ke Showroom'}</span>
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>

            <p className="text-center text-xs text-stone-600 pt-1">
              Belum punya akun?{' '}
              <Link
                href="/register"
                className="font-bold text-neutral-950 underline decoration-stone-400 hover:decoration-[#9E211F] hover:text-[#9E211F] underline-offset-4 transition"
              >
                Daftar sekarang
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}