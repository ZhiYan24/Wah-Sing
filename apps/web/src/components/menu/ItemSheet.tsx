import { Flame, Minus, Plus, X } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";

import { priceAmount, type MenuItem, type MenuItemPrice } from "@/lib/menu";

export function ItemSheet({
  item,
  onClose,
  onAdd,
}: {
  item: MenuItem;
  onClose: () => void;
  onAdd: (item: MenuItem, price: MenuItemPrice) => void;
}) {
  const [priceId, setPriceId] = useState(item.prices[0]?.id ?? null);
  const [quantity, setQuantity] = useState(1);
  const selected = item.prices.find((price) => price.id === priceId) ?? null;
  const seasonal = selected?.priceCents == null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label="Close item details"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="item-sheet-title"
        className="relative max-h-[85dvh] w-full overflow-y-auto rounded-t-2xl border-t-4 border-[#D7B34E] bg-white px-4 pt-3 pb-6 shadow-2xl"
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 id="item-sheet-title" className="text-lg font-semibold text-[#252525]">
            <span className="inline-flex items-center gap-1.5">
              {item.name}
              {item.isSpicy && <SpicyMark />}
            </span>
          </h2>
          <button type="button" className="p-1 text-[#252525]" aria-label="Close" onClick={onClose}>
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="mb-4 h-36 w-full rounded-md bg-[#F5F5F5]" aria-hidden />
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium text-[#252525]">Choose one</legend>
          {item.prices.map((price) => {
            const checked = price.id === priceId;
            return (
              <label
                key={price.id}
                className={`flex items-center justify-between gap-3 rounded-md border px-3 py-3 text-sm ${
                  checked ? "border-[#D7B34E]" : "border-[#DDDDDD]"
                }`}
              >
                <span className="flex items-center gap-2 text-[#252525]">
                  <input
                    type="radio"
                    name="menu-item-price"
                    className="accent-[#A51F24]"
                    checked={checked}
                    onChange={() => setPriceId(price.id)}
                  />
                  {price.label ?? priceAmount(price)}
                </span>
                {price.label && <span className="text-[#252525]">{priceAmount(price)}</span>}
              </label>
            );
          })}
        </fieldset>
        <div className="mt-5 flex items-center justify-between">
          <span className="text-sm font-medium text-[#252525]">Quantity</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="flex size-9 items-center justify-center rounded-full border border-[#D7B34E] text-[#A51F24] disabled:opacity-40"
              aria-label="Decrease quantity"
              disabled={quantity <= 1}
              onClick={() => setQuantity((current) => Math.max(1, current - 1))}
            >
              <Minus className="size-4" aria-hidden />
            </button>
            <span className="w-6 text-center text-base text-[#252525]">{quantity}</span>
            <button
              type="button"
              className="flex size-9 items-center justify-center rounded-full border border-[#D7B34E] text-[#A51F24]"
              aria-label="Increase quantity"
              onClick={() => setQuantity((current) => current + 1)}
            >
              <Plus className="size-4" aria-hidden />
            </button>
          </div>
        </div>
        {seasonal && (
          <p className="mt-4 text-sm text-[#252525]">This price is confirmed at the restaurant.</p>
        )}
        <button
          type="button"
          className="mt-4 h-12 w-full rounded-md bg-[#A51F24] text-base font-medium text-white disabled:opacity-40"
          disabled={seasonal || selected == null}
          onClick={() => {
            if (!selected) {
              return;
            }
            onAdd(item, selected);
            onClose();
          }}
        >
          Add to Cart
        </button>
      </div>
    </div>,
    document.body,
  );
}

export function SpicyMark() {
  return <Flame className="size-3.5 shrink-0 text-[#A51F24]" aria-label="Hot and spicy" />;
}
