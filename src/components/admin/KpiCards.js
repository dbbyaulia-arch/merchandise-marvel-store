'use client';
import { BarChart3, ShoppingBag, Ticket } from 'lucide-react';

export default function KpiCards({ trafficCount, conversionRate, totalOrders, aov }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      <div className="bg-[#FAF9F6] rounded-2xl border border-stone-200/90 p-5 shadow-2xs flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-stone-500">Total Traffic (Page Views)</p>
          <p className="text-2xl font-extrabold text-neutral-950 mt-1">
            {trafficCount} Kunjungan
          </p>
        </div>
        <div className="w-11 h-11 rounded-2xl bg-stone-200/70 text-neutral-900 flex items-center justify-center">
          <BarChart3 className="w-5 h-5" />
        </div>
      </div>

      <div className="bg-[#FAF9F6] rounded-2xl border border-stone-200/90 p-5 shadow-2xs flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-stone-500">Conversion Rate</p>
          <p className="text-2xl font-extrabold text-neutral-950 mt-1">
            {conversionRate}%{' '}
            <span className="text-xs font-normal text-stone-400">
              ({totalOrders} Transaksi)
            </span>
          </p>
        </div>
        <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200/60 flex items-center justify-center">
          <ShoppingBag className="w-5 h-5" />
        </div>
      </div>

      <div className="bg-[#FAF9F6] rounded-2xl border border-stone-200/90 p-5 shadow-2xs flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-stone-500">Average Order Value (AOV)</p>
          <p className="text-2xl font-extrabold text-neutral-950 mt-1">
            Rp {aov.toLocaleString('id-ID')}
          </p>
        </div>
        <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-800 border border-amber-200/60 flex items-center justify-center">
          <Ticket className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}