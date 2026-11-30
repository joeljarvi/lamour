import { getTranslations } from "next-intl/server";
import AddPlanToCart from "./AddPlanToCart";
import Ticker from "./Ticker";
import { cn } from "@/lib/utils";
import { BOX_LOOK, CAPTION_LOOK, COVER_BOX } from "@/lib/coverStyles";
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
};

export default async function SubscriptionPlans() {
  const [plans, t] = await Promise.all([
    client.withConfig({ useCdn: false }).fetch<Plan[]>(subscriptionPlansQuery),
    getTranslations("Checkout"),
  ]);

  // The plans as the shop's covers in view 2 (four a row, a square box)
  const view = 2;
  const perPeriod = (plan: Plan) =>
    t(plan.interval === "month" ? "perMonth" : "perYear", {
      count: plan.intervalCount ?? 1,
    });

  return (
    // Laid out as the shop (ShopClient): the heading on the navbar's 12
    // columns (20px in, 12px apart), then the plans as shop covers.
    // id: the subscribe page's submenu link ("Prenumerationer")
    <section id="plans" data-section="plans" className="mt-48 pb-24 px-3">
      <div className="pt-3 flex flex-col gap-3">
        <div className="-mx-3 px-5 lg:grid lg:grid-cols-12 lg:gap-x-3">
          {/* "Prenumerationer" with the number raised */}
          <h2 className="font-baskervilleNeoText text-1 lg:col-span-2">
            {t("plansTitle")}
            <sup className="ml-0.5">{plans.length}</sup>
          </h2>
        </div>
        {plans.length === 0 ? (
          <p className="px-2 font-baskervilleNeoText text-1 text-neutral-500">
            {t("noPlans")}
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-x-5 gap-y-10 -mx-3 px-5 lg:grid-cols-4 list-none">
            {plans.map((plan) => (
              <li key={plan._id} className="flex flex-col">
                {/* The box, as a shop cover's; a placeholder in the
                    image's place (3:4, as a cover) */}
                <div className={cn(COVER_BOX, "w-full", BOX_LOOK[view])}>
                  <span
                    aria-hidden
                    className="block h-full aspect-3/4 bg-neutral-300 drop-shadow-[0_1px_3px_rgb(0_0_0/0.15)]"
                  />
                </div>
                {/* The caption, as a shop cover's: the title (a ticker if
                    too long) and the price on the right (the theme's
                    colour, small capitals, swashes; a click puts the plan
                    in the cart); below the title its details */}
                <div
                  className={cn(
                    "flex flex-col items-start gap-0 text-foreground",
                    CAPTION_LOOK(view),
                  )}
                >
                  <div className="flex w-full min-w-0 items-baseline gap-x-3">
                    <h3 className="min-w-0 flex-1 text-left">
                      <Ticker
                        text={plan.title}
                        align="left"
                        className="font-baskervilleNeoText text-2 tracking-normal [font-variant-caps:all-small-caps]"
                      />
                    </h3>
                    <div className="ml-9 shrink-0 font-baskervilleNeoText text-2 tracking-wide text-primary [font-variant-caps:all-small-caps] [font-feature-settings:'swsh'_1]">
                      {/* Into the cart (with how often it's billed, e.g.
                          "/ år", for the cart to show) */}
                      <AddPlanToCart
                        plan={plan}
                        period={perPeriod(plan).replace(/^SEK\s*/, "")}
                        label={`${plan.price} ${perPeriod(plan)}`}
                        className="normal-case tracking-wide cursor-pointer underline-offset-4 hover:underline"
                      />
                    </div>
                  </div>
                  {/* The plan's details: its description and where it
                      ships */}
                  <div className="mt-2 flex flex-col gap-1 font-baskervilleNeoText text-1 text-neutral-600">
                    {plan.description && <p>{plan.description}</p>}
                    <p>{t(`zone_${plan.zone}`)}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
