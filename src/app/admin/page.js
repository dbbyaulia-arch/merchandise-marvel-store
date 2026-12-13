'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { Search, Package, Sparkles } from 'lucide-react';
import AdminSidebar from '@/components/admin/AdminSidebar';
import KpiCards from '@/components/admin/KpiCards';
import ProductsTab from '@/components/admin/ProductsTab';
import HeroFilterManagerTab from '@/components/admin/HeroFilterManagerTab';
import OrdersTab from '@/components/admin/OrdersTab';
import OrdersTrackingTab from '@/components/admin/OrdersTrackingTab';
import VouchersTab from '@/components/admin/VouchersTab';
import ProductFormModal from '@/components/admin/ProductFormModal';

export default function AdminPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState('products');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [adminSearch, setAdminSearch] = useState('');

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [trafficCount, setTrafficCount] = useState(0);

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProd, setEditingProd] = useState(null);

  useEffect(() => {
    if (window.innerWidth < 768) {
      setSidebarCollapsed(true);
    }
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    if (
      tabParam &&
      ['dashboard', 'products', 'orders', 'vouchers', 'heroes'].includes(tabParam)
    ) {
      setActiveTab(tabParam);
    }
    verifyAdminRole();
  }, []);

  const verifyAdminRole = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.replace('/login');
      return;
    }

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

    if (resolvedRole?.trim().toLowerCase() !== 'admin') {
      router.replace('/');
      return;
    }

    setCurrentUser(user);
    setAuthorized(true);
    loadAdminData();
  };

  const loadAdminData = async () => {
    const [prodsRes, vchRes, viewsRes, ordsJoinRes] = await Promise.all([
      supabase.from('products').select('*').order('created_at', { ascending: false }),
      supabase.from('vouchers').select('*'),
      supabase.from('page_views').select('id', { count: 'exact' }),
      supabase
        .from('orders')
        .select(
          '*, profiles(full_name, email), order_items(quantity, price, variant_label, products(name))'
        )
        .order('created_at', { ascending: false }),
    ]);

    if (viewsRes.error) {
      console.error('Error load page_views:', viewsRes.error.message);
    }

    let finalOrders = ordsJoinRes.data;

    if (ordsJoinRes.error) {
      console.warn('Join orders fallback aktif:', ordsJoinRes.error.message);
      const [rawOrdersRes, profilesRes, itemsRes] = await Promise.all([
        supabase.from('orders').select('*').order('created_at', { ascending: false }),
        supabase.from('profiles').select('id, full_name, email'),
        supabase.from('order_items').select('*'),
      ]);

      const prodsList = prodsRes.data || [];
      const profilesMap = Object.fromEntries(
        (profilesRes.data || []).map((prof) => [prof.id, prof])
      );
      const prodsMap = Object.fromEntries(prodsList.map((prod) => [prod.id, prod]));

      finalOrders = (rawOrdersRes.data || []).map((ord) => ({
        ...ord,
        profiles: profilesMap[ord.user_id] || null,
        order_items: (itemsRes.data || [])
          .filter((it) => it.order_id === ord.id)
          .map((it) => ({
            ...it,
            products: prodsMap[it.product_id] || { name: 'Produk' },
          })),
      }));
    }

    const resolvedTraffic =
      typeof viewsRes.count === 'number'
        ? viewsRes.count
        : (viewsRes.data?.length ?? 0);

    setProducts(prodsRes.data || []);
    setOrders(finalOrders || []);
    setVouchers(vchRes.data || []);
    setTrafficCount(resolvedTraffic);
  };

  if (!authorized) {
    return null;
  }

  const totalOrders = orders.length;
  const totalRevenue = orders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
  const conversionRate =
    trafficCount > 0 ? ((totalOrders / trafficCount) * 100).toFixed(1) : '0.0';
  const aov = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

  const filteredProducts = products.filter(
    (p) =>
      p.name?.toLowerCase().includes(adminSearch.toLowerCase()) ||
      p.category?.toLowerCase().includes(adminSearch.toLowerCase())
  );

  const isCatalogSection =
    activeTab === 'products' || activeTab === 'dashboard' || activeTab === 'heroes';

  return (
    <div className="min-h-screen bg-[#F2F0EC] text-neutral-950 flex">
      <AdminSidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        productsCount={products.length}
        ordersCount={orders.length}
        vouchersCount={vouchers.length}
        onLogout={async () => {
          await supabase.auth.signOut();
          router.push('/login');
        }}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-[#FAF9F6]/90 backdrop-blur-md border-b border-stone-200/90 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={adminSearch}
              onChange={(e) => setAdminSearch(e.target.value)}
              placeholder="Cari produk atau kategori..."
              className="w-full bg-stone-200/60 rounded-xl pl-10 pr-4 py-2 text-sm font-medium text-neutral-950 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-neutral-950/20 focus:bg-white transition"
            />
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-bold text-neutral-950">Administrator</p>
              <p className="text-[11px] text-stone-500">{currentUser?.email}</p>
            </div>
            <div className="w-9 h-9 rounded-full bg-neutral-950 text-white font-bold text-xs flex items-center justify-center shadow-2xs">
              {(currentUser?.email?.[0] || 'A').toUpperCase()}
            </div>
          </div>
        </header>

        <main className="p-6 max-w-7xl w-full mx-auto space-y-6">
          <KpiCards
            trafficCount={trafficCount}
            conversionRate={conversionRate}
            totalOrders={totalOrders}
            aov={aov}
          />

          {isCatalogSection && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('products')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                  activeTab !== 'heroes'
                    ? 'bg-neutral-950 text-white border-neutral-950 shadow-2xs'
                    : 'bg-[#FAF9F6] text-neutral-800 border-stone-300 hover:border-neutral-950'
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                Kelola Produk ({products.length})
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('heroes')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                  activeTab === 'heroes'
                    ? 'bg-[#9E211F] text-white border-[#9E211F] shadow-2xs'
                    : 'bg-[#FAF9F6] text-neutral-800 border-stone-300 hover:border-[#9E211F]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Filter Hero (Spider-Man, Thor, dll.)
              </button>
            </div>
          )}

          {(activeTab === 'products' || activeTab === 'dashboard') && (
            <ProductsTab
              totalProductCount={products.length}
              filteredProducts={filteredProducts}
              onOpenAddModal={() => setShowAddModal(true)}
              onOpenEditModal={(product) => setEditingProd(product)}
              onReload={loadAdminData}
            />
          )}

          {activeTab === 'heroes' && (
            <HeroFilterManagerTab onReload={loadAdminData} />
          )}

          {activeTab === 'orders' && (
            <div className="space-y-6">
              <OrdersTrackingTab onReload={loadAdminData} />
              <OrdersTab orders={orders} onReload={loadAdminData} />
            </div>
          )}

          {activeTab === 'vouchers' && (
            <VouchersTab vouchers={vouchers} onReload={loadAdminData} />
          )}
        </main>
      </div>

      <ProductFormModal
        isOpen={showAddModal}
        mode="add"
        onClose={() => setShowAddModal(false)}
        onSuccess={loadAdminData}
      />

      <ProductFormModal
        isOpen={Boolean(editingProd)}
        mode="edit"
        initialProduct={editingProd}
        onClose={() => setEditingProd(null)}
        onSuccess={loadAdminData}
      />
    </div>
  );
}