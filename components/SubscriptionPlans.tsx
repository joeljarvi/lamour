import { getTranslations } from "next-intl/server";
import Image from "next/image";
import { urlFor } from "@/lib/sanity/image";
import AddPlanToCart from "./AddPlanToCart";
import Ticker from "./Ticker";
import { HAND } from "@/lib/handStyles";
import { cn } from "@/lib/utils";
import {
  COVER_CELL,
  COVER_GRID,
  TILE_BOX,
  TILE_CAPTION,
  TILE_IMAGE,
} from "@/lib/coverStyles";
import { client } from "@/lib/sanity/client";
import { subscriptionPlansQuery } from "@/lib/sanity/queries";
import type { ShippingZone } from "@/lib/shipping";

type Plan = {
  _id: string;
  title: string;
  description?: string;
  price: number;
  interval: "month" | "year";
  intervalCount?: number;
  zone: ShippingZone;
  image?: { asset?: unknown; alt?: string };
};

export default async function SubscriptionPlans() {
  const [plans, t, tIssue] = await Promise.all([
    client.withConfig({ useCdn: false }).fetch<Plan[]>(subscriptionPlansQuery),
    getTranslations("Checkout"),
    getTranslations("Issue"),
  ]);

  // How often a plan is billed ("SEK / år")
  const perPeriod = (plan: Plan) =>
    t(plan.interval === "month" ? "perMonth" : "perYear", {
      count: plan.intervalCount ?? 1,
    });

  return (
    // The plans in the same grid as the shop's covers (COVER_GRID: the size
    // chosen in "Inställningar"), each as a cover: a placeholder in the
    // image's place, the caption centred below.
    // id: the subscribe page's submenu link ("Prenumerationer")
    <section
      id="plans"
      data-section="plans"
      className="px-3 pt-24 pb-24 lg:pt-64"
    >
      {plans.length === 0 ? (
        <p className="px-6 text-center font-baskervilleNeoText text-2 text-neutral-500">
          {t("noPlans")}
        </p>
      ) : (
        <ul className={COVER_GRID}>
          {plans.map((plan) => {
            const period = perPeriod(plan).replace(/^SEK\s*/, "");
            return (
              // id: the menu's link to it (SubscribeSubmenu)
              <li
                key={plan._id}
                id={`plan-${plan._id}`}
                className={cn(COVER_CELL, "flex scroll-mt-20 flex-col")}
              >
                {/* The box, as a cover's (3:4): the plan's image (Sanity),
                    whole, as large as fits, as an issue's cover; a grey
                    placeholder if it has none */}
                <div className={TILE_BOX}>
                  {plan.image?.asset ? (
                    <Image
                      src={urlFor(plan.image).width(1200).url()}
                      alt={plan.image.alt ?? plan.title}
                      width={1200}
                      height={1600}
                      sizes="(min-width: 1024px) 25vw, 100vw"
                      className={TILE_IMAGE}
                    />
                  ) : (
                    <span
                      aria-hidden
                      className="block size-full bg-neutral-300 drop-shadow-[0_1px_3px_rgb(0_0_0/0.15)]"
                    />
                  )}
                </div>
                {/* The caption, as a shop cover's: the title in bold (a
                    ticker if too long), right below it the price, putting
                    the plan in the cart; then its details */}
                <div
                  className={cn(
                    TILE_CAPTION,
                    "flex flex-col items-center text-center",
                  )}
                >
                  <h3 className="w-full min-w-0 font-bold">
                    <Ticker
                      text={plan.title}
                      className="font-baskervilleNeoText text-2"
                    />
                  </h3>
                  {/* The price, then the details */}
                  <p className="text-1 text-primary">
                    {`${plan.price} kr ${period}`}
                  </p>
                  {/* Its details: its description and where it ships */}
                  <div className="pt-3 flex flex-col text-neutral-600">
                    {plan.description && <p>{plan.description}</p>}
                    <p>{t(`zone_${plan.zone}`)}</p>
                  </div>
                  {/* "Köp nu ☞" below them: into the cart (with how often
                      it's billed, e.g. "/ år", for the cart to show),
                      opening it */}
                  <AddPlanToCart
                    plan={plan}
                    period={period}
                    ariaLabel={`${tIssue("buyNow")}: ${plan.title}`}
                    label={
                      <>
                        {tIssue("buyNow")}
                        <span aria-hidden className={HAND}>
                          ☞
                        </span>
                      </>
                    }
                    className="mt-3 inline-flex cursor-pointer items-baseline gap-x-3 transition-opacity hover:opacity-50"
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
