"use client";

import { TO_GRID, useRouter } from "@/i18n/navigation";
import IssuePage from "@/components/IssuePage";
import { type Issue } from "@/lib/contexts/IssuesContext";

export default function ShopIssuePage({ issue }: { issue: Issue }) {
  const router = useRouter();
  // Closed: back to the grid, not the hero above it
  return <IssuePage issue={issue} onClose={() => router.push(...TO_GRID)} />;
}
