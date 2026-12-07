"use client";

import { useState } from "react";
import ReturnForm from "./ReturnForm";

export default function SaleRow({ sale, warehouses, canEdit }) {
  const [showReturn, setShowReturn] = useState(false);
  const totalReturned = (sale.returns || []).reduce((sum, r) => sum + r.quantity, 0);
  const remaining = sale.quantity - totalReturned;
  const fullyReturned = remaining <= 0;

  return (
    <div className="border-t border-line pt-2 first:border-t-0 first:pt-0">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-sm font-semibold">
          {sale.items?.code} ×{sale.quantity}
        </p>
        <div className="flex items-center gap-2">
          {totalReturned > 0 ? (
            <span className="whitespace-nowrap rounded-[7px] bg-low-bg px-2 py-1 font-mono text-[11px] font-semibold text-low">
              {totalReturned} returned
            </span>
          ) : null}
          {fullyReturned ? (
            <span className="text-[11px] text-faint">Fully returned</span>
          ) : canEdit ? (
            <button
              onClick={() => setShowReturn((v) => !v)}
              className="whitespace-nowrap rounded-[9px] border border-line-strong bg-chip-alt px-2.5 py-1 text-xs font-medium"
            >
              {showReturn ? "Cancel" : "Record return"}
            </button>
          ) : null}
        </div>
      </div>

      {showReturn && canEdit ? <ReturnForm saleId={sale.id} warehouses={warehouses} maxQuantity={remaining} /> : null}
    </div>
  );
}
