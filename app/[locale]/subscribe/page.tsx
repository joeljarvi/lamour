import SubscriptionPlans from "@/components/SubscriptionPlans";
import HomeHero from "@/components/HomeHero";
import { randomMediaImage } from "@/lib/randomMediaImage";

export const revalidate = 3600;

// Subscribe: its hero (the subscribe text from Hero Texts), the
// subscription plans, then the subscribe screen
export default async function Subscribe() {
  // A random image from the Media Library for the hero
  const heroImage = await randomMediaImage("subscribe");
  return (
    <div className="relative flex flex-col">
      {/* The hero, as the home page's */}
      <HomeHero image={heroImage} />
      {/* The subscription plans, each leading to the checkout */}
      <SubscriptionPlans />
    </div>
  );
}
