import { cache } from "react";
import { HEX_COLOR } from "@/lib/hexColor";
import { client } from "@/lib/sanity/client";
import { siteSettingsQuery } from "@/lib/sanity/queries";

// Site Settings in Sanity. Straight from Sanity, not its CDN, as Hero Pages
export const getSiteSettings = cache(async () => {
  const set = await client
    .withConfig({ useCdn: false })
    .fetch<{ primaryColor?: string | null } | null>(siteSettingsQuery)
    .catch(() => null);
  const color = set?.primaryColor?.trim();
  return {
    // Not set (or not a colour): the theme's own (globals.css)
    primaryColor: color && HEX_COLOR.test(color) ? color : undefined,
  };
});
