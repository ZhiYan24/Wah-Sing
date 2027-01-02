import { createFileRoute, Link, Navigate } from "@tanstack/react-router";

import { useCart } from "@/components/cart/CartProvider";
import { RestaurantHeader } from "@/components/menu/RestaurantHeader";
import { useLanguage } from "@/lib/language";
import { formatCents } from "@/lib/menu";

export const Route = createFileRoute("/confirmation")({
  component: ConfirmationPage,
});

function ConfirmationPage() {
  const { lastOrder } = useCart();
  const { t } = useLanguage();

  if (!lastOrder) {
    return <Navigate to="/cart" />;
  }

  return (
    <div className="min-h-full bg-white text-[#252525]">
      <RestaurantHeader />
      <div className="h-14" aria-hidden />
      <div className="px-4 py-8">
        <h1 className="text-xl font-semibold">{t("orderConfirmation")}</h1>
        <p className="mt-2 text-sm text-neutral-600">{t("orderPlaced")}</p>
        <p className="mt-4 text-sm">{t("orderNumber", { number: lastOrder.orderNumber })}</p>
        <p className="mt-2 text-sm">
          {t("total")} {formatCents(lastOrder.subtotalCents)}
        </p>
        <Link to="/" className="mt-6 inline-flex text-sm text-[#A51F24] underline">
          {t("backToMenu")}
        </Link>
      </div>
    </div>
  );
}
