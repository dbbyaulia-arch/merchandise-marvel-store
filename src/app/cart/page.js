'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Trash2, ArrowLeft, ShoppingBag } from 'lucide-react';

const getCartItemKey = (item) =>
  `${item.id}::${item.selected_size || ''}::${item.selected_color || ''}`;

export default function CartPage() {
  const [cart, setCart] = useState([]);

  useEffect(() => {
    setCart(JSON.parse(localStorage.getItem('cart') || '[]'));
  }, []);

  const syncCartStorage = (updated) => {
    setCart(updated);
    localStorage.setItem('cart', JSON.stringify(updated));
    localStorage.setItem('tokokita_cart', JSON.stringify(updated));
    window.dispatchEvent(new Event('cart-updated'));
  };

  const updateQty = (itemKey, delta) => {
    const updated = cart.map((item) => {
      if (getCartItemKey(item) === itemKey) {
        const maxStock = Math.max(1, Number(item.stock || 1));
        const nextQty = Math.max(1, Math.min(maxStock, Number(item.quantity || 1) + delta));
        return { ...item, quantity: nextQty };
      }
      return item;
    });
    syncCartStorage(updated);
  };

  const removeItem = (itemKey) => {
    const updated = cart.filter((item) => getCartItemKey(item) !== itemKey);
    syncCartStorage(updated);
  };

  const subtotal = cart.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
    0
  );

  return (
    <div className="min-h-screen bg-transparent py-6 px-6 sm:px-20 lg:px-32 pb-20">
      <div className="max-w-3xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white hover:bg-neutral-950 hover:text-white text-neutral-800 border border-stone-300 text-xs font-bold tracking-wider uppercase shadow-sm transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Lanjut Belanja
        </Link>

        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-950 mt-5 mb-6">
          Keranjang Belanja
        </h1>

        {cart.length === 0 ? (
          <div className="bg-white/95 backdrop-blur-md rounded-3xl p-10 text-center shadow-xl border border-stone-200/90 space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#EAE8E4] mx-auto flex items-center justify-center text-neutral-700">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-neutral-800">
              Keranjang belanja Anda masih kosong.
            </p>
            <Link
              href="/"
              className="inline-block px-6 py-3 rounded-full bg-neutral-950 hover:bg-blue-600 text-white text-xs font-bold tracking-wider uppercase transition"
            >
              Mulai Belanja di Showroom
            </Link>
          </div>
        ) : (
          <div className="bg-white/95 backdrop-blur-md rounded-3xl p-6 sm:p-8 shadow-xl border border-stone-200/90 space-y-5">
            <div className="divide-y divide-stone-200/80">
              {cart.map((item) => {
                const itemKey = getCartItemKey(item);
                const maxStock = Math.max(1, Number(item.stock || 1));

                return (
                  <div
                    key={itemKey}
                    className="py-4 first:pt-0 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-16 h-20 sm:w-20 sm:h-24 rounded-2xl bg-[#EAE8E4]/70 border border-stone-200/80 flex items-center justify-center p-2 shrink-0">
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="w-full h-full object-contain"
                          style={{
                            filter: 'drop-shadow(0 8px 10px rgba(15, 23, 42, 0.22))',
                          }}
                        />
                      </div>
                      <div className="space-y-1 min-w-0">
                        <h3 className="text-base font-bold text-neutral-950">{item.name}</h3>

                        {/* Label Varian Warna & Ukuran */}
                        {(item.selected_color || item.selected_size) && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            {item.selected_color && (
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold bg-stone-100 border border-stone-300/80 text-neutral-800 px-2.5 py-0.5 rounded-full">
                                <span
                                  className="w-2.5 h-2.5 rounded-full border border-stone-400/80 shrink-0"
                                  style={{
                                    backgroundColor: item.selected_color_hex || '#171717',
                                  }}
                                />
                                Warna: {item.selected_color}
                              </span>
                            )}
                            {item.selected_size && (
                              <span className="inline-flex items-center text-[11px] font-semibold bg-stone-100 border border-stone-300/80 text-neutral-800 px-2.5 py-0.5 rounded-full">
                                Ukuran: {item.selected_size}
                              </span>
                            )}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <p className="text-sm font-extrabold text-blue-600">
                            Rp {Number(item.price).toLocaleString('id-ID')}
                          </p>
                          <span className="text-[11px] text-stone-500">
                            • Sisa stok: {item.stock}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 ml-auto">
                      <div className="inline-flex items-center rounded-full border border-stone-300 bg-stone-50/80 p-1">
                        <button
                          type="button"
                          disabled={item.quantity <= 1}
                          onClick={() => updateQty(itemKey, -1)}
                          className="w-7 h-7 rounded-full hover:bg-white disabled:opacity-40 font-bold text-neutral-900 transition"
                        >
                          -
                        </button>
                        <span className="w-8 text-center text-xs font-bold text-neutral-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= maxStock}
                          onClick={() => updateQty(itemKey, 1)}
                          className="w-7 h-7 rounded-full hover:bg-white disabled:opacity-40 font-bold text-neutral-900 transition"
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(itemKey)}
                        aria-label="Hapus item"
                        className="p-2 rounded-full text-stone-400 hover:text-red-600 hover:bg-red-50 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-stone-200/80 pt-5 mt-6 flex justify-between items-center">
              <span className="text-sm font-medium text-neutral-600">Subtotal Produk:</span>
              <span className="text-xl sm:text-2xl font-extrabold text-neutral-950">
                Rp {subtotal.toLocaleString('id-ID')}
              </span>
            </div>

            <Link
              href="/checkout"
              className="block w-full text-center py-3.5 px-6 rounded-full bg-neutral-950 hover:bg-blue-600 text-white text-xs sm:text-sm font-bold tracking-wider uppercase shadow-md transition"
            >
              Lanjut ke Checkout →
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}