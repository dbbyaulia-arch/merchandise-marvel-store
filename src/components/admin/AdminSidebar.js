'use client';
import Link from 'next/link';
import {
  Package,
  ShoppingBag,
  Ticket,
  BarChart3,
  Store,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';

export default function AdminSidebar({
  collapsed,
  onToggleCollapse,
  activeTab,
  onSelectTab,
  productsCount,
  ordersCount,
  vouchersCount,
  onLogout,
}) {
  return (
    <aside
      className={`${
        collapsed ? 'w-20' : 'w-64'
      } bg-[#FAF9F6] border-r border-stone-200/90 flex flex-col justify-between p-4 transition-all duration-300 shrink-0`}
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2 pt-1">
          {!collapsed && (
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-neutral-950" />
              <span className="font-extrabold tracking-[0.04em] text-neutral-950">
                Merchandise Marvel store <span className="text-stone-500 font-bold">Admin</span>
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={onToggleCollapse}
            className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-200/60 hover:text-neutral-950 transition"
            title="Toggle Sidebar"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="space-y-1.5">
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs transition ${
              activeTab === 'dashboard'
                ? 'bg-neutral-950 text-white font-semibold shadow-2xs'
                : 'text-stone-600 hover:bg-stone-200/60 hover:text-neutral-950 font-medium'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <BarChart3 className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Dashboard &amp; Statistik</span>}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('products')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs transition ${
              activeTab === 'products'
                ? 'bg-neutral-950 text-white font-semibold shadow-2xs'
                : 'text-stone-600 hover:bg-stone-200/60 hover:text-neutral-950 font-medium'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Package className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Kelola Produk &amp; Stok</span>}
            </span>
            {!collapsed && (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  activeTab === 'products'
                    ? 'bg-white/20 text-white'
                    : 'bg-stone-200/80 text-stone-700'
                }`}
              >
                {productsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('orders')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs transition ${
              activeTab === 'orders'
                ? 'bg-neutral-950 text-white font-semibold shadow-2xs'
                : 'text-stone-600 hover:bg-stone-200/60 hover:text-neutral-950 font-medium'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <ShoppingBag className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Pesanan &amp; Logistik</span>}
            </span>
            {!collapsed && (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  activeTab === 'orders'
                    ? 'bg-white/20 text-white'
                    : 'bg-stone-200/80 text-stone-700'
                }`}
              >
                {ordersCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('vouchers')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs transition ${
              activeTab === 'vouchers'
                ? 'bg-neutral-950 text-white font-semibold shadow-2xs'
                : 'text-stone-600 hover:bg-stone-200/60 hover:text-neutral-950 font-medium'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Ticket className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Voucher Promo</span>}
            </span>
            {!collapsed && (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  activeTab === 'vouchers'
                    ? 'bg-white/20 text-white'
                    : 'bg-stone-200/80 text-stone-700'
                }`}
              >
                {vouchersCount}
              </span>
            )}
          </button>
        </nav>
      </div>

      <div className="space-y-2 border-t border-stone-200/80 pt-4">
        <Link
          href="/"
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-neutral-800 hover:bg-stone-200/60 transition"
        >
          <Store className="w-4 h-4 text-neutral-950 shrink-0" />
          {!collapsed && <span>Lihat Halaman Pembeli</span>}
        </Link>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 transition"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
}