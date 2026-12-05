'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { ShoppingBag, ShieldCheck, LogOut, Menu, X, User } from 'lucide-react';

function AdminSwitcherBarContent() {
  const pathname = usePathname();
  const router = useRouter();
  const dropdownRef = useRef(null);

  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const syncCartCount = () => {
      const saved = JSON.parse(
        localStorage.getItem('cart') || localStorage.getItem('tokokita_cart') || '[]'
      );
      const total = saved.reduce((acc, item) => acc + Number(item.quantity || 1), 0);
      setCartCount(total);
    };
    syncCartCount();
    window.addEventListener('storage', syncCartCount);
    window.addEventListener('cart-updated', syncCartCount);
    return () => {
      window.removeEventListener('storage', syncCartCount);
      window.removeEventListener('cart-updated', syncCartCount);
    };
  }, [pathname]);

  useEffect(() => {
    let mounted = true;

    const checkSessionAndRole = async (sessionUser = null) => {
      let current = sessionUser;
      if (!current) {
        const { data: sessionData } = await supabase.auth.getSession();
        current = sessionData?.session?.user || null;
      }
      if (!current) {
        const { data } = await supabase.auth.getUser();
        current = data?.user || null;
      }
      if (!mounted) return;
      setUser(current);

      if (!current) {
        setIsAdmin(false);
        return;
      }

      const [{ data: byId }, { data: byEmail }] = await Promise.all([
        supabase.from('profiles').select('role').eq('id', current.id),
        current.email
          ? supabase.from('profiles').select('role').ilike('email', current.email.trim())
          : Promise.resolve({ data: [] }),
      ]);

      const rows = [...(byId || []), ...(byEmail || [])];
      const adminFlag = rows.some(
        (r) => String(r.role || '').trim().toLowerCase() === 'admin'
      );
      if (mounted) setIsAdmin(adminFlag);
    };

    checkSessionAndRole();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      checkSessionAndRole(session?.user || null);
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, [pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogoutClick = async () => {
    setProfileOpen(false);
    setMobileMenuOpen(false);
    await supabase.auth.signOut();
    setUser(null);
    setIsAdmin(false);
    router.push('/login');
  };

  if (pathname?.startsWith('/admin')) return null;

  const isShowroomHome = pathname === '/';
  const userInitial = (
    user?.user_metadata?.full_name?.[0] ||
    user?.email?.[0] ||
    'U'
  ).toUpperCase();

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-colors overflow-visible ${
        isShowroomHome
          ? 'mt-10 sm:mt-12 bg-transparent'
          : 'mt-10 sm:mt-12 bg-white/75 backdrop-blur-md border-b border-stone-200/70'
      }`}
    >
      {/* === BARIS MENU NAVBAR === */}
      <div className="relative max-w-7xl mx-auto h-16 sm:h-18 px-6 sm:px-16 lg:px-32 flex items-center justify-between">
        {/* Logo Brand Kiri */}
        <Link
          href="/"
          className="font-extrabold tracking-[0.06em] uppercase text-sm sm:text-base text-[#E23636] hover:text-[#C62828] transition leading-tight"
        >
          Merchandise Marvel Store
        </Link>

        {/* Navigasi Desktop Kanan */}
        <nav className="hidden md:flex items-center gap-7 lg:gap-9">
          <Link
            href="/"
            className={`text-[13px] font-medium transition ${
              pathname === '/'
                ? 'text-neutral-950 font-semibold'
                : 'text-neutral-700 hover:text-neutral-950'
            }`}
          >
            Koleksi
          </Link>
          <Link
            href="/orders"
            className={`text-[13px] font-medium transition ${
              pathname === '/orders'
                ? 'text-neutral-950 font-semibold'
                : 'text-neutral-700 hover:text-neutral-950'
            }`}
          >
            Pesanan
          </Link>
          <Link
            href="/legal"
            className={`text-[13px] font-medium transition ${
              pathname === '/legal'
                ? 'text-neutral-950 font-semibold'
                : 'text-neutral-700 hover:text-neutral-950'
            }`}
          >
            FAQ &amp; Legal
          </Link>

          {isAdmin && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-semibold px-5 py-2.5 rounded-full transition shadow-sm"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              Panel Admin
            </Link>
          )}

          <Link
            href="/cart"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-neutral-800 hover:text-neutral-950 transition"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>({cartCount})</span>
          </Link>

          {user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                aria-label="Menu Profil"
                className="w-8 h-8 rounded-full border border-stone-300/90 bg-white/90 hover:bg-white hover:border-neutral-950 text-xs font-bold text-neutral-900 flex items-center justify-center transition shadow-2xs"
              >
                {userInitial}
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2.5 w-60 rounded-2xl bg-white shadow-xl border border-stone-200 p-3.5 z-50 space-y-2.5">
                  <div className="border-b border-stone-100 pb-2">
                    <p className="text-[11px] uppercase tracking-wider text-stone-400 font-semibold">
                      Akun Aktif
                    </p>
                    <p className="text-xs font-semibold text-neutral-900 truncate mt-0.5">
                      {user.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogoutClick}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 transition"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Keluar (Logout)
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-stone-300/90 bg-white/90 hover:bg-white hover:border-neutral-950 text-xs font-semibold text-neutral-900 transition"
            >
              <User className="w-3.5 h-3.5" /> Masuk
            </Link>
          )}
        </nav>

        {/* Navigasi Mobile */}
        <div className="flex md:hidden items-center gap-4">
          <Link
            href="/cart"
            className="inline-flex items-center gap-1 text-xs font-bold text-neutral-900"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>({cartCount})</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle Menu"
            className="p-2 rounded-full border border-stone-300 bg-white/90 text-neutral-900"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Slide-down Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white/95 backdrop-blur-md border-b border-stone-300/80 px-6 py-4 space-y-3 shadow-lg">
          <div className="flex flex-col space-y-2.5 text-sm font-medium text-neutral-800">
            <Link href="/" onClick={() => setMobileMenuOpen(false)}>
              Koleksi
            </Link>
            <Link href="/orders" onClick={() => setMobileMenuOpen(false)}>
              Pesanan
            </Link>
            <Link href="/legal" onClick={() => setMobileMenuOpen(false)}>
              FAQ &amp; Legal
            </Link>
          </div>

          {isAdmin && (
            <Link
              href="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center gap-1.5 bg-neutral-950 text-white text-xs font-semibold px-4 py-2 rounded-full"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" /> Panel Admin
            </Link>
          )}

          <div className="pt-2 border-t border-stone-300/60 flex items-center justify-between">
            {user ? (
              <>
                <span className="text-xs text-stone-600 truncate max-w-[180px]">{user.email}</span>
                <button
                  type="button"
                  onClick={handleLogoutClick}
                  className="text-xs font-semibold text-red-600"
                >
                  Logout
                </button>
              </>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="text-xs font-semibold text-neutral-900 underline"
              >
                Masuk / Daftar
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export default function AdminSwitcherBar() {
  return (
    <Suspense fallback={null}>
      <AdminSwitcherBarContent />
    </Suspense>
  );
}