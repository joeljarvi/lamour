import issue from "./issue";
import article from "./article";
import author from "./author";
import series from "./series";
import mediaItem from "./mediaItem";
import shippingRates from "./shippingRates";
import subscriptionPlan from "./subscriptionPlan";
import order from "./order";
import page from "./page";
import siteSettings from "./siteSettings";

export const schemaTypes = [
  siteSettings,
  page,
  shippingRates,
  subscriptionPlan,
  issue,
  article,
  author,
  series,
  mediaItem,
  order,
];
