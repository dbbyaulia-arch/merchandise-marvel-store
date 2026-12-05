'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Ticket,
  Heart,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

export default function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const router = useRouter();

  // Daftar Otomatis via Google (Tanpa Isi Form)
  const handleGoogleRegister = async () => {
    setErrorMsg('');
    setGoogleLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/`,
        },
      });
      if (error) throw error;
    } catch (err) {
      setErrorMsg(`Gagal daftar Google: ${err.message}`);
      setGoogleLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();

    try {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: { data: { full_name: cleanName } },
      });

      if (error) throw error;

      if (data?.user) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          email: cleanEmail,
          full_name: cleanName,
          role: 'customer',
        });
      }

      setLoading(false);

      // Jika opsi Confirm Email sudah dimatikan, user otomatis punya session & langsung masuk ke beranda
      if (data?.session) {
        router.push('/');
        router.refresh();
      } else {
        alert('Pendaftaran berhasil! Silakan login.');
        router.push('/login');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Terjadi kesalahan saat mendaftarkan akun.');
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
        {/* PANEL KIRI: BENEFIT KEANGGOTAAN SHOWROOM */}
        <div className="md:col-span-5 bg-[#171717] text-[#FAF9F6] p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#9E211F]" />

          <div className="space-y-6 relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold tracking-wider uppercase text-stone-200">
              <span className="w-2 h-2 rounded-full bg-[#C93B38]" />
              <span>Member Showroom</span>
            </div>

            <div className="space-y-2.5">
              <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight leading-snug text-white">
                Mulai Koleksi Merchandise Resmi Anda.
              </h2>
              <p className="text-xs sm:text-sm text-stone-400 leading-relaxed">
                Buat akun gratis dalam hitungan detik untuk menikmati kemudahan berbelanja, klaim voucher promo, dan menyimpan item incaran.
              </p>
            </div>
          </div>

          <div className="space-y-3.5 pt-8 mt-8 border-t border-white/10 relative z-10 text-xs text-stone-300">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center shrink-0 text-white">
                <Ticket className="w-4 h-4" />
              </div>
              <span>Akses kode voucher diskon khusus member</span>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center shrink-0 text-white">
                <Heart className="w-4 h-4" />
              </div>
              <span>Simpan produk ke daftar Wishlist pribadi</span>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center shrink-0 text-white">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <span>Riwayat transaksi &amp; alamat tersimpan aman</span>
            </div>
          </div>
        </div>

        {/* PANEL KANAN: FORMULIR PENDAFTARAN */}
        <div className="md:col-span-7 p-8 sm:p-10 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto space-y-5">
            <div className="space-y-1.5">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#9E211F]">
                Merchandise Marvel Store
              </p>
              <h1 className="text-2xl font-extrabold text-neutral-950 tracking-tight">
                Daftar Akun Baru
              </h1>
              <p className="text-xs text-stone-500">
                Daftar otomatis 1-klik dengan Google atau isi formulir di bawah ini.
              </p>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Tombol Google 1-Klik */}
            <button
              type="button"
              onClick={handleGoogleRegister}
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
                  d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.25 0-6-2.19-6.98-5.14H1.01v3.14C3.05 21.2 7.24 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.02 14.03c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.17H1.01C.37 7.45 0 8.89 0 10.42s.37 2.97 1.01 4.25l4.01-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.79 0 3.41.62 4.68 1.82l3.51-3.51C18.07 1.19 15.3 0 12 0 7.24 0 3.05 2.8 1.01 6.83l4.01 3.14c.98-2.95 3.73-5.22 6.98-5.22Z"
                />
              </svg>
              <span>
                {googleLoading ? 'Menghubungkan ke Google...' : 'Daftar dengan Google'}
              </span>
            </button>

            {/* Pemisah */}
            <div className="relative flex items-center justify-center">
              <div className="border-t border-stone-200 w-full" />
              <span className="bg-[#FAF9F6] px-3 text-[11px] font-medium text-stone-400 uppercase tracking-wider shrink-0">
                atau daftar manual
              </span>
              <div className="border-t border-stone-200 w-full" />
            </div>

            {/* Form Pendaftaran Manual */}
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label
                  htmlFor="register-name"
                  className="block text-xs font-bold text-neutral-800 mb-1.5"
                >
                  Nama Lengkap
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="register-name"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="Contoh: Tony Stark"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-white border border-stone-300 rounded-xl pl-10 pr-4 py-2.5 text-sm font-medium text-neutral-950 placeholder:text-stone-400 focus:outline-none focus:border-neutral-950 focus:ring-2 focus:ring-neutral-950/10 transition"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="register-email"
                  className="block text-xs font-bold text-neutral-800 mb-1.5"
                >
                  Alamat Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="register-email"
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
                <label
                  htmlFor="register-password"
                  className="block text-xs font-bold text-neutral-800 mb-1.5"
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    placeholder="Minimal 6 karakter"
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
                <span>{loading ? 'Memproses...' : 'Daftar Sekarang'}</span>
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>

            <p className="text-center text-xs text-stone-600 pt-1">
              Sudah punya akun?{' '}
              <Link
                href="/login"
                className="font-bold text-neutral-950 underline decoration-stone-400 hover:decoration-[#9E211F] hover:text-[#9E211F] underline-offset-4 transition"
              >
                Login sekarang
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}