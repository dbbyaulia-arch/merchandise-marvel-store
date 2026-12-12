'use client';
import { useState } from 'react';
import { Truck, Copy, Check, Clock, CheckCircle2 } from 'lucide-react';

export default function OrderTrackingTimeline({ order }) {
  const [copied, setCopied] = useState(false);

  if (!order) return null;

  const history = Array.isArray(order.tracking_history) ? order.tracking_history : [];
  const isPendingApproval = order.approval_status === 'pending_approval';

  const handleCopyResi = async () => {
    if (!order.tracking_number) return;
    try {
      await navigator.clipboard.writeText(order.tracking_number);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="mt-3 bg-stone-50/95 border border-stone-200/90 rounded-2xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Truck className="w-4 h-4 text-[#9E211F]" />
          <span className="text-xs font-extrabold uppercase tracking-wider text-neutral-900">
            Lacak Pengiriman ({order.shipping_courier || 'Kurir'})
          </span>
        </div>

        {isPendingApproval ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-100/80 px-2.5 py-0.5 rounded-full">
            <Clock className="w-3 h-3" /> Menunggu Persetujuan &amp; Resi Admin
          </span>
        ) : order.tracking_number ? (
          <button
            type="button"
            onClick={handleCopyResi}
            className="inline-flex items-center gap-1.5 font-mono text-xs font-bold bg-white border border-stone-300 hover:border-neutral-950 text-neutral-900 px-3 py-1 rounded-full transition cursor-pointer"
          >
            <span>{order.tracking_number}</span>
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-700" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-stone-500" />
            )}
          </button>
        ) : null}
      </div>

      {history.length > 0 && (
        <div className="space-y-2.5 pt-1">
          {[...history].reverse().map((step, idx) => (
            <div key={idx} className="flex items-start gap-2.5 text-xs">
              <CheckCircle2
                className={`w-4 h-4 mt-0.5 shrink-0 ${
                  idx === 0 ? 'text-[#9E211F]' : 'text-stone-400'
                }`}
              />
              <div className="min-w-0">
                <p
                  className={`font-semibold ${
                    idx === 0 ? 'text-neutral-950' : 'text-stone-600'
                  }`}
                >
                  {step.description}
                </p>
                <p className="text-[11px] text-stone-400">
                  {step.location ? `${step.location} • ` : ''}
                  {step.timestamp
                    ? new Date(step.timestamp).toLocaleString('id-ID')
                    : ''}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}