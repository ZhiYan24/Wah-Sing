import { Link } from "@tanstack/react-router";
import { Plus, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { useCart } from "@/components/cart/CartProvider";
import { ItemSheet, SpicyMark } from "@/components/menu/ItemSheet";
import { RestaurantHeader } from "@/components/menu/RestaurantHeader";
import { $api } from "@/lib/apiClient";
import { useLanguage } from "@/lib/language";
import {
  filterMenu,
  rowPriceText,
  type MenuCategory,
  type MenuItem,
  type MenuItemPrice,
} from "@/lib/menu";
import {
  translateCategoryName,
  translateCategoryNote,
  translateItemName,
  translatePriceLabel,
} from "@/lib/translate";

const HEADER_AND_NAV = 108;

export function MenuHome() {
  const cart = useCart();
  const { language, t } = useLanguage();
  const { data: categories, isPending, isError } = $api.useQuery("get", "/menu");
  const [query, setQuery] = useState("");
  const visibleCategories = useMemo(
    () => (categories ? filterMenu(categories, query, language) : undefined),
    [categories, language, query],
  );
  const [activeId, setActiveId] = useState<number | null>(null);
  const [selected, setSelected] = useState<{ item: MenuItem; categoryName: string } | null>(null);
  const [addedName, setAddedName] = useState<string | null>(null);
  const [navPinned, setNavPinned] = useState(false);
  const sectionRefs = useRef(new Map<number, HTMLElement>());
  const navRef = useRef<HTMLDivElement>(null);
  const navSentinelRef = useRef<HTMLDivElement>(null);
  const scrollingTo = useRef<number | null>(null);
  const scrollLockCleanup = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!visibleCategories?.length) {
      setActiveId(null);
      return;
    }
    setActiveId((current) =>
      visibleCategories.some((category) => category.id === current)
        ? current
        : (visibleCategories[0]?.id ?? null),
    );
  }, [visibleCategories]);

  useEffect(() => {
    document.querySelector("main")?.scrollTo({ top: 0 });
  }, [query]);

  useEffect(() => {
    if (!visibleCategories?.length) {
      return;
    }

    const menu = visibleCategories;

    function onScroll() {
      const sentinel = navSentinelRef.current;
      if (sentinel) {
        setNavPinned(sentinel.getBoundingClientRect().top <= 56);
      }
      if (scrollingTo.current != null) {
        return;
      }
      let currentId = menu[0]?.id ?? null;
      for (const category of menu) {
        const section = sectionRefs.current.get(category.id);
        if (!section) {
          continue;
        }
        if (section.getBoundingClientRect().top <= HEADER_AND_NAV + 8) {
          currentId = category.id;
        }
      }
      setActiveId(currentId);
    }

    const scroller = document.querySelector("main");
    scroller?.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => scroller?.removeEventListener("scroll", onScroll);
  }, [visibleCategories]);

  useEffect(() => {
    if (activeId == null || !navRef.current) {
      return;
    }
    const nav = navRef.current;
    const button = nav.querySelector<HTMLElement>(`[data-category-id="${activeId}"]`);
    if (!button) {
      return;
    }
    const left = button.offsetLeft - (nav.clientWidth - button.offsetWidth) / 2;
    nav.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [activeId]);

  useEffect(() => {
    if (!addedName) {
      return;
    }
    const timeout = window.setTimeout(() => setAddedName(null), 2200);
    return () => window.clearTimeout(timeout);
  }, [addedName]);

  function scrollToCategory(category: MenuCategory) {
    const section = sectionRefs.current.get(category.id);
    const scroller = document.querySelector("main");
    if (!section || !scroller) {
      return;
    }
    scrollLockCleanup.current?.();
    scrollingTo.current = category.id;
    setActiveId(category.id);
    const top =
      section.getBoundingClientRect().top -
      scroller.getBoundingClientRect().top +
      scroller.scrollTop -
      HEADER_AND_NAV;
    scroller.scrollTo({ top, behavior: "smooth" });

    const finish = () => {
      scrollLockCleanup.current?.();
      if (scrollingTo.current === category.id) {
        scrollingTo.current = null;
      }
    };
    const onScrollEnd = () => finish();
    scroller.addEventListener("scrollend", onScrollEnd);
    const timeout = window.setTimeout(finish, 1500);
    scrollLockCleanup.current = () => {
      scroller.removeEventListener("scrollend", onScrollEnd);
      window.clearTimeout(timeout);
      scrollLockCleanup.current = null;
    };

    if (Math.abs(scroller.scrollTop - top) < 2) {
      finish();
    }
  }

  function displayedPriceText(prices: MenuItem["prices"]) {
    const priceText = rowPriceText(prices);
    if (priceText === "Show details") {
      return t("showDetails");
    }
    if (priceText === "Seasonal") {
      return t("seasonal");
    }
    return priceText;
  }

  return (
    <div className="min-h-full bg-white text-[#252525]">
      <RestaurantHeader />
      <div className="h-14" aria-hidden />
      <section className="bg-white px-4 py-4">
        <h1 className="text-xl font-semibold">{t("welcome")}</h1>
        <p className="mt-1 text-sm text-neutral-600">{t("welcomeBody")}</p>
        <label className="relative mt-3 block">
          <span className="sr-only">{t("searchMenu")}</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-500"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("searchMenu")}
            className="h-11 w-full rounded-md border border-[#DDDDDD] bg-white pr-3 pl-9 text-sm outline-none focus:border-[#A51F24]"
          />
        </label>
      </section>
      {visibleCategories && visibleCategories.length > 0 && (
        <>
          <div ref={navSentinelRef} />
          {navPinned && <div className="h-[49px]" aria-hidden />}
          <div
            className={`z-20 border-b border-[#DDDDDD] bg-white ${
              navPinned ? "fixed inset-x-0 top-14" : ""
            }`}
          >
            <div
              ref={navRef}
              className="flex gap-5 overflow-x-auto px-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {visibleCategories.map((category) => {
                const active = category.id === activeId;
                return (
                  <button
                    key={category.id}
                    type="button"
                    data-category-id={category.id}
                    className={`shrink-0 border-b-2 py-3 text-sm whitespace-nowrap ${
                      active ? "border-[#A51F24] text-[#A51F24]" : "border-transparent text-black"
                    }`}
                    onClick={() => scrollToCategory(category)}
                  >
                    {translateCategoryName(category.name, language)}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
      <div className="px-4 pb-28">
        {isPending && <p className="py-8 text-sm text-neutral-600">{t("loadingMenu")}</p>}
        {isError && <p className="py-8 text-sm text-[#A51F24]">{t("menuLoadError")}</p>}
        {query.trim() && visibleCategories?.length === 0 && (
          <p className="py-8 text-sm text-neutral-600">{t("noSearchResults")}</p>
        )}
        {visibleCategories?.map((category) => (
          <section
            key={category.id}
            ref={(node) => {
              if (node) {
                sectionRefs.current.set(category.id, node);
              } else {
                sectionRefs.current.delete(category.id);
              }
            }}
            className="pt-6"
          >
            <h2 className="text-lg font-bold">{translateCategoryName(category.name, language)}</h2>
            {category.note && (
              <p className="mt-1 text-sm text-neutral-600">
                {translateCategoryNote(category.note, language)}
              </p>
            )}
            <ul>
              {category.items.map((item) => {
                const priceText = displayedPriceText(item.prices);
                const itemName = translateItemName(item.name, language);
                return (
                  <li key={item.id} className="flex gap-3 border-b border-[#DDDDDD] py-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">
                        <span className="inline-flex items-center gap-1.5">
                          {itemName}
                          {item.isSpicy && <SpicyMark />}
                        </span>
                      </p>
                      {priceText && (
                        <button
                          type="button"
                          className={`mt-1 text-sm ${priceText === t("showDetails") ? "text-[#A51F24]" : "text-[#252525]"}`}
                          onClick={() => setSelected({ item, categoryName: category.name })}
                        >
                          {priceText}
                        </button>
                      )}
                    </div>
                    <div className="relative size-20 shrink-0 rounded-md bg-[#F5F5F5]">
                      <button
                        type="button"
                        className="absolute -right-1 -bottom-1 flex size-7 items-center justify-center rounded-full bg-[#A51F24] text-white"
                        aria-label={t("addItem", { name: itemName })}
                        onClick={() => setSelected({ item, categoryName: category.name })}
                      >
                        <Plus className="size-4" aria-hidden />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      {addedName && (
        <p
          role="status"
          className="fixed bottom-20 left-1/2 z-30 w-max max-w-[calc(100%-1rem)] -translate-x-1/2 rounded-full bg-[#246B3C] px-2.5 py-1.5 text-center text-[10px] font-medium whitespace-nowrap text-white"
        >
          {t("addedToCart", { name: addedName })}
        </p>
      )}
      <Link
        to="/cart"
        className="fixed bottom-5 left-1/2 z-20 -translate-x-1/2 rounded-full bg-[#A51F24] px-6 py-3 text-sm font-medium text-white"
      >
        {t("checkCart")}
      </Link>
      {selected && (
        <ItemSheet
          key={selected.item.id}
          item={selected.item}
          showPreparation={selected.categoryName !== "Extras"}
          onClose={() => setSelected(null)}
          onAdd={(item, price, quantity, instructions, preparation) => {
            cart.addItem(item, price, quantity, instructions, selected.categoryName, preparation);
            setAddedName(addedToCartName(item, price, language));
          }}
        />
      )}
    </div>
  );
}

function addedToCartName(
  item: MenuItem,
  price: MenuItemPrice,
  language: Parameters<typeof translateItemName>[1],
) {
  const itemName = translateItemName(item.name, language);
  const label = translatePriceLabel(price.label, language);
  return label ? `${itemName} ${label}` : itemName;
}
