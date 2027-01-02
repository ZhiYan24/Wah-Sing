import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Minus, Plus, ShoppingCart } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";

import { useCart } from "@/components/cart/CartProvider";
import { ItemSheet, SpicyMark } from "@/components/menu/ItemSheet";
import { useSession } from "@/lib/authClient";
import {
  displayedPreparation,
  itemFromLine,
  lineTotalCents,
  lineUnitCents,
  selectedPrice,
  type CartLine,
} from "@/lib/cart";
import { useLanguage } from "@/lib/language";
import { formatCents } from "@/lib/menu";
import { translateItemName, translatePreparation, translatePriceLabel } from "@/lib/translate";

export function CartPage() {
  const cart = useCart();
  const { language, t } = useLanguage();
  const { data: auth } = useSession();
  const navigate = useNavigate();
  const [editing, setEditing] = useState<CartLine | null>(null);
  const [removing, setRemoving] = useState<CartLine | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState<string | null>(null);
  const nameValue = customerName ?? auth?.user?.name ?? "";

  async function placeOrder() {
    setError(null);
    if (!nameValue.trim()) {
      setError(t("customerNameRequired"));
      return;
    }
    try {
      await cart.placeOrder(nameValue);
      await navigate({ to: "/confirmation" });
    } catch {
      setError(t("placeOrderError"));
    }
  }

  return (
    <div className="min-h-full bg-white text-[#252525]">
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-[#DDDDDD] bg-white px-2">
        <Link
          to="/"
          className="flex size-10 items-center justify-center"
          aria-label={t("backToMenu")}
        >
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <h1 className="absolute left-1/2 -translate-x-1/2 text-base font-semibold">
          {t("myCart")}
        </h1>
        <div className="size-10" aria-hidden />
      </header>
      <div className="h-14" aria-hidden />
      {cart.lines.length === 0 ? (
        <EmptyCart />
      ) : (
        <div className="px-4 pb-10">
          <ul>
            {cart.lines.map((line) => (
              <CartItemRow
                key={line.id}
                line={line}
                onIncrease={() => cart.setQuantity(line.id, line.quantity + 1)}
                onDecrease={() => {
                  if (line.quantity <= 1) {
                    setRemoving(line);
                    return;
                  }
                  cart.setQuantity(line.id, line.quantity - 1);
                }}
                onEdit={() => setEditing(line)}
                onRemove={() => setRemoving(line)}
              />
            ))}
          </ul>
          <section className="mt-6">
            <div className="flex items-center justify-between text-lg font-bold">
              <span>{t("total")}</span>
              <span>{formatCents(cart.subtotalCents)}</span>
            </div>
            <label className="mt-4 block">
              <span className="text-sm font-medium text-[#252525]">{t("customerName")}</span>
              <input
                className="mt-2 h-11 w-full rounded-md border border-[#DDDDDD] px-3 text-sm text-[#252525]"
                value={nameValue}
                onChange={(event) => setCustomerName(event.target.value)}
                placeholder={t("customerNamePlaceholder")}
                autoComplete="name"
              />
            </label>
            {error && <p className="mt-3 text-sm text-[#A51F24]">{error}</p>}
            <button
              type="button"
              className="mt-4 h-12 w-full rounded-md bg-[#A51F24] text-base font-medium text-white"
              onClick={() => void placeOrder()}
            >
              {t("placeOrder")}
            </button>
          </section>
        </div>
      )}
      {editing && (
        <ItemSheet
          key={editing.id}
          item={itemFromLine(editing)}
          mode="edit"
          showPreparation={editing.categoryName !== "Extras"}
          initialPriceId={editing.priceId}
          initialInstructions={editing.instructions}
          initialPreparation={displayedPreparation(editing) ?? "Regular"}
          onClose={() => setEditing(null)}
          onAdd={(_item, price, _quantity, instructions, preparation) => {
            cart.updateLine(editing.id, price, instructions, preparation);
          }}
        />
      )}
      {removing && (
        <RemoveDialog
          itemName={translateItemName(removing.name, language)}
          onCancel={() => setRemoving(null)}
          onConfirm={() => {
            cart.removeLine(removing.id);
            setRemoving(null);
          }}
        />
      )}
    </div>
  );
}

function CartItemRow({
  line,
  onIncrease,
  onDecrease,
  onEdit,
  onRemove,
}: {
  line: CartLine;
  onIncrease: () => void;
  onDecrease: () => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const { language, t } = useLanguage();
  const price = selectedPrice(line);
  const itemName = translateItemName(line.name, language);
  const preparation = displayedPreparation(line);
  const details = [
    translatePriceLabel(price?.label ?? null, language),
    preparation ? translatePreparation(preparation, language) : null,
  ].filter(Boolean);

  return (
    <li className="flex gap-3 border-b border-[#DDDDDD] py-4">
      <div className="size-20 shrink-0 rounded-md bg-[#F5F5F5]" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-medium">
          <span className="inline-flex items-center gap-1.5">
            {itemName}
            {line.isSpicy && <SpicyMark />}
          </span>
        </p>
        <p className="mt-1 text-sm">{formatCents(lineUnitCents(line))}</p>
        {details.length > 0 && (
          <p className="mt-1 text-sm break-words text-neutral-600">{details.join(" · ")}</p>
        )}
        {line.instructions && (
          <p className="mt-1 text-sm break-words text-neutral-600">{line.instructions}</p>
        )}
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            className="flex size-7 items-center justify-center rounded border border-[#DDDDDD] text-[#252525] active:border-[#A51F24] active:text-[#A51F24]"
            aria-label={t("decreaseQtyOf", { name: itemName })}
            onClick={onDecrease}
          >
            <Minus className="size-3.5" aria-hidden />
          </button>
          <span className="min-w-5 text-center text-sm">{line.quantity}</span>
          <button
            type="button"
            className="flex size-7 items-center justify-center rounded border border-[#DDDDDD] text-[#252525] active:border-[#A51F24] active:text-[#A51F24]"
            aria-label={t("increaseQtyOf", { name: itemName })}
            onClick={onIncrease}
          >
            <Plus className="size-3.5" aria-hidden />
          </button>
        </div>
        <div className="mt-2 flex gap-4 text-sm">
          <button type="button" className="text-[#252525] active:text-[#A51F24]" onClick={onEdit}>
            {t("edit")}
          </button>
          <button type="button" className="text-[#252525] active:text-[#A51F24]" onClick={onRemove}>
            {t("remove")}
          </button>
        </div>
      </div>
      <p className="shrink-0 text-right text-sm font-medium">{formatCents(lineTotalCents(line))}</p>
    </li>
  );
}

function EmptyCart() {
  const { t } = useLanguage();
  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col items-center justify-center px-6 text-center">
      <ShoppingCart className="size-12 text-neutral-400" aria-hidden />
      <h2 className="mt-4 text-lg font-semibold">{t("emptyCart")}</h2>
      <p className="mt-2 text-sm text-neutral-600">{t("emptyCartBody")}</p>
      <Link
        to="/"
        className="mt-6 inline-flex h-11 items-center rounded-md bg-[#A51F24] px-5 text-sm font-medium text-white"
      >
        {t("browseMenu")}
      </Link>
    </div>
  );
}

function RemoveDialog({
  itemName,
  onCancel,
  onConfirm,
}: {
  itemName: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { t } = useLanguage();
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center px-6">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label={t("cancelRemove")}
        onClick={onCancel}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="remove-item-title"
        className="relative w-full max-w-sm rounded-xl bg-white p-5 shadow-2xl"
      >
        <h2 id="remove-item-title" className="text-base font-semibold">
          {t("removeItem")}
        </h2>
        <p className="mt-2 text-sm text-neutral-600">{t("removeConfirm", { name: itemName })}</p>
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" className="px-3 py-2 text-sm" onClick={onCancel}>
            {t("cancel")}
          </button>
          <button
            type="button"
            className="rounded-md bg-[#A51F24] px-3 py-2 text-sm font-medium text-white"
            onClick={onConfirm}
          >
            {t("remove")}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
