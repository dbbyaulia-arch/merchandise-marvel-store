'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function VouchersTab({ vouchers, onReload }) {
  const [newVoucher, setNewVoucher] = useState({ code: '', discount_amount: '15000' });

  const handleAddVoucher = async (e) => {
    e.preventDefault();
    const cleanCode = newVoucher.code.toUpperCase().trim();
    if (!cleanCode) return;

    const { error } = await supabase.from('vouchers').insert([
      {
        code: cleanCode,
        discount_amount: Number(newVoucher.discount_amount || 0),
        is_active: true,
      },
    ]);
    if (error) return alert(`Gagal menambah voucher: ${error.message}`);
    setNewVoucher({ code: '', discount_amount: '15000' });
    onReload();
  };

  const deleteVoucher = async (id) => {
    await supabase.from('vouchers').delete().eq('id', id);
    onReload();
  };

  return (
    <div className="bg-[#FAF9F6] rounded-2xl border border-stone-200/90 p-6 shadow-2xs space-y-4">
      <h2 className="text-lg font-extrabold text-neutral-950">Kelola Kode Voucher Diskon</h2>
      <form onSubmit={handleAddVoucher} className="flex flex-wrap gap-3">
        <input
          required
          placeholder="Kode Voucher (misal: MARVEL20K)"
          value={newVoucher.code}
          onChange={(e) => setNewVoucher({ ...newVoucher, code: e.target.value })}
          className="border border-stone-300 bg-white text-neutral-950 font-medium placeholder:text-stone-400 p-2.5 rounded-xl text-sm uppercase"
        />
        <input
          required
          type="text"
          inputMode="numeric"
          placeholder="Nominal Potongan (Rp)"
          value={newVoucher.discount_amount}
          onChange={(e) =>
            setNewVoucher({
              ...newVoucher,
              discount_amount: e.target.value.replace(/\D/g, ''),
            })
          }
          className="border border-stone-300 bg-white text-neutral-950 font-medium placeholder:text-stone-400 p-2.5 rounded-xl text-sm w-48"
        />
        <button className="bg-neutral-950 hover:bg-neutral-800 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition">
          + Tambah Voucher
        </button>
      </form>

      <div className="flex flex-wrap gap-2.5 pt-2">
        {vouchers.map((v) => (
          <div
            key={v.id}
            className="flex items-center gap-2 bg-stone-100 border border-stone-300 px-3.5 py-2 rounded-xl text-sm"
          >
            <span className="font-bold text-neutral-950">{v.code}</span>
            <span className="text-stone-600">
              (-Rp {Number(v.discount_amount).toLocaleString('id-ID')})
            </span>
            <button
              onClick={() => deleteVoucher(v.id)}
              className="text-red-500 text-xs ml-1 font-bold hover:text-red-700"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}