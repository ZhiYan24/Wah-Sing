import { Flame, Minus, Plus, X } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";

import { PREPARATIONS, type Preparation } from "@/lib/cart";
import { useLanguage } from "@/lib/language";
import { priceAmount, type MenuItem, type MenuItemPrice } from "@/lib/menu";
import { translateItemName, translatePreparation, translatePriceLabel } from "@/lib/translate";

export function ItemSheet({
  item,
  onClose,
  onAdd,
  mode = "add",
  showPreparation = false,
  initialPriceId,
  initialInstructions = "",
  initialPreparation = "Regular",
}: {
  item: MenuItem;
  onClose: () => void;
  onAdd: (
    item: MenuItem,
    price: MenuItemPrice,
    quantity: number,
    instructions: string,
    preparation: Preparation | null,
  ) => void;
  mode?: "add" | "edit";
  showPreparation?: boolean;
  initialPriceId?: number;
  initialInstructions?: string;
  initialPreparation?: Preparation;
}) {
  const { language, t } = useLanguage();
  const [priceId, setPriceId] = useState(initialPriceId ?? item.prices[0]?.id ?? null);
  const [quantity, setQuantity] = useState(1);
  const [instructions, setInstructions] = useState(initialInstructions);
  const [preparation, setPreparation] = useState<Preparation>(initialPreparation);
  const selected = item.prices.find((price) => price.id === priceId) ?? null;
  const seasonal = selected?.priceCents == null;
  const editing = mode === "edit";
  const itemName = translateItemName(item.name, language);
  const selectedLabel = selected ? translatePriceLabel(selected.label, language) : null;

  function displayedAmount(price: MenuItemPrice) {
    return price.priceCents == null ? t("seasonal") : priceAmount(price);
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label={t("closeItem")}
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
              {itemName}
              {item.isSpicy && <SpicyMark />}
            </span>
          </h2>
          <button
            type="button"
            className="p-1 text-[#252525]"
            aria-label={t("close")}
            onClick={onClose}
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="mb-4 h-36 w-full rounded-md bg-[#F5F5F5]" aria-hidden />
        {item.prices.length > 1 ? (
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium text-[#252525]">{t("chooseOne")}</legend>
            {item.prices.map((price) => {
              const checked = price.id === priceId;
              const label = translatePriceLabel(price.label, language);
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
                    {price.priceCents == null ? t("seasonal") : (label ?? displayedAmount(price))}
                  </span>
                  {label && price.priceCents != null && (
                    <span className="text-[#252525]">{displayedAmount(price)}</span>
                  )}
                </label>
              );
            })}
          </fieldset>
        ) : (
          selected && (
            <p className="flex items-center justify-between gap-3 text-sm text-[#252525]">
              {selected.priceCents == null ? (
                <span>{t("seasonal")}</span>
              ) : selectedLabel ? (
                <>
                  <span>{selectedLabel}</span>
                  <span>{displayedAmount(selected)}</span>
                </>
              ) : (
                <span>{displayedAmount(selected)}</span>
              )}
            </p>
          )
        )}
        {showPreparation && (
          <fieldset className="mt-5">
            <legend className="mb-2 text-sm font-medium text-[#252525]">{t("preparation")}</legend>
            <div className="grid grid-cols-3 gap-2">
              {PREPARATIONS.map((option) => {
                const checked = option === preparation;
                return (
                  <label
                    key={option}
                    className={`flex items-center justify-center rounded-md border px-2 py-3 text-sm text-[#252525] ${
                      checked ? "border-[#D7B34E]" : "border-[#DDDDDD]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="menu-item-preparation"
                      className="sr-only"
                      checked={checked}
                      onChange={() => setPreparation(option)}
                    />
                    {translatePreparation(option, language)}
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}
        <label className="mt-5 block">
          <span className="text-sm font-medium text-[#252525]">{t("orderNotes")}</span>
          <textarea
            className="mt-2 min-h-20 w-full rounded-md border border-[#DDDDDD] px-3 py-2 text-sm text-[#252525]"
            value={instructions}
            onChange={(event) => setInstructions(event.target.value)}
            placeholder={t("optional")}
          />
        </label>
        {!editing && (
          <div className="mt-5 flex items-center justify-between">
            <span className="text-sm font-medium text-[#252525]">{t("quantity")}</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="flex size-9 items-center justify-center rounded-full border border-[#D7B34E] text-[#A51F24] disabled:opacity-40"
                aria-label={t("decreaseQty")}
                disabled={quantity <= 1}
                onClick={() => setQuantity((current) => Math.max(1, current - 1))}
              >
                <Minus className="size-4" aria-hidden />
              </button>
              <span className="w-6 text-center text-base text-[#252525]">{quantity}</span>
              <button
                type="button"
                className="flex size-9 items-center justify-center rounded-full border border-[#D7B34E] text-[#A51F24]"
                aria-label={t("increaseQty")}
                onClick={() => setQuantity((current) => current + 1)}
              >
                <Plus className="size-4" aria-hidden />
              </button>
            </div>
          </div>
        )}
        {seasonal && <p className="mt-4 text-sm text-[#252525]">{t("seasonalConfirm")}</p>}
        <button
          type="button"
          className="mt-4 h-12 w-full rounded-md bg-[#A51F24] text-base font-medium text-white disabled:opacity-40"
          disabled={seasonal || selected == null}
          onClick={() => {
            if (!selected) {
              return;
            }
            onAdd(
              item,
              selected,
              editing ? 1 : quantity,
              instructions,
              showPreparation ? preparation : null,
            );
            onClose();
          }}
        >
          {editing ? t("saveChanges") : t("addToCart")}
        </button>
      </div>
    </div>,
    document.body,
  );
}

export function SpicyMark() {
  const { t } = useLanguage();
  return <Flame className="size-3.5 shrink-0 text-[#A51F24]" aria-label={t("hotAndSpicy")} />;
}
