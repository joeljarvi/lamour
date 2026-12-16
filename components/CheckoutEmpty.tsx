"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCart } from "@/lib/contexts/CartContext";

// In the checkout's hero when there's nothing to pay for: "Korgen är tom."
// and the way back to the shop (there's no form below it then: CheckoutClient)
export default function CheckoutEmpty() {
  const t = useTranslations("Checkout");
  const { items } = useCart();
  if (items.length > 0) return null;
  return (
    <>
      <p>{t("emptyCart")}</p>
      <Link href="/" className="underline-offset-4 hover:underline">
        {t("backToShop")}
      </Link>
    </>
  );
}
