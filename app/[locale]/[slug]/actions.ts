"use server";

import { getPage, unlock } from "@/lib/sanity/pages";

// The password form (PasswordForm): the page shows once it's right
export async function unlockPage(
  slug: string,
  _state: { wrong: boolean },
  form: FormData,
) {
  const page = await getPage(slug, "sv");
  const right =
    !!page && (await unlock(page, String(form.get("password") ?? "")));
  // Guessing made slow
  if (!right) await new Promise((r) => setTimeout(r, 1000));
  return { wrong: !right };
}
