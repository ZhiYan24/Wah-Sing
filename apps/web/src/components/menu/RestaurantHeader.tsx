import { Link } from "@tanstack/react-router";
import { ShoppingCart, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useCart } from "@/components/cart/CartProvider";
import { LanguageSwitcher } from "@/components/menu/LanguageSwitcher";
import { signIn, signOut, useSession } from "@/lib/authClient";
import { useLanguage } from "@/lib/language";

export function RestaurantHeader() {
  const { itemCount } = useCart();
  const { t } = useLanguage();
  const { data: auth } = useSession();
  const user = auth?.user;
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handlePointerDown);
    }
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between bg-[#D7B34E] px-4 text-[#A51F24]">
      <div className="flex items-center gap-1">
        <span className="text-lg font-semibold tracking-wide">{t("restaurantTitle")}</span>
        <LanguageSwitcher />
      </div>
      <div className="flex items-center gap-1">
        <div className="relative" ref={menuRef}>
          {user ? (
            <button
              type="button"
              className="rounded-full p-2"
              aria-label={t("account")}
              aria-expanded={open}
              onClick={() => setOpen((current) => !current)}
            >
              <User className="size-5" aria-hidden />
            </button>
          ) : (
            <button
              type="button"
              className="rounded-full p-2"
              aria-label={t("signIn")}
              onClick={() => signIn()}
            >
              <User className="size-5" aria-hidden />
            </button>
          )}
          {user && open && (
            <div className="absolute right-0 z-50 mt-2 w-52 overflow-hidden rounded-lg border border-[#DDDDDD] bg-white py-2 text-[#252525] shadow-lg">
              <div className="px-4 py-2">
                <p className="truncate text-sm font-medium">{user.name}</p>
                <p className="mt-0.5 truncate text-sm text-neutral-600">{user.email}</p>
                {user.role === "admin" && (
                  <Link
                    to="/dashboard"
                    onClick={() => setOpen(false)}
                    className="mt-3 flex h-8 items-center justify-center rounded-md border border-[#DDDDDD] text-sm"
                  >
                    {t("adminDashboard")}
                  </Link>
                )}
                <button
                  type="button"
                  className="mt-2 h-8 w-full rounded-md bg-[#A51F24] text-sm text-white"
                  onClick={() => {
                    setOpen(false);
                    signOut();
                  }}
                >
                  {t("signOut")}
                </button>
              </div>
            </div>
          )}
        </div>
        <Link
          to="/cart"
          className="relative rounded-full p-2"
          aria-label={
            itemCount > 0
              ? t("cartCount", {
                  count: itemCount,
                  unit: itemCount === 1 ? t("item") : t("items"),
                })
              : t("cart")
          }
        >
          <ShoppingCart className="size-5" aria-hidden />
          {itemCount > 0 && (
            <span className="absolute top-0.5 right-0 flex min-w-4 items-center justify-center rounded-full bg-[#A51F24] px-1 text-[10px] leading-4 font-semibold text-white">
              {itemCount}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}
