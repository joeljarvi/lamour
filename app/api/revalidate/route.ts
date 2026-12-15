import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { parseBody } from "next-sanity/webhook";

// Called by Sanity (its webhook: sanity.io/manage → API → Webhooks) when
// something is published, changed or deleted: the site's pages are made
// anew on their next visit, instead of within the hour (their
// `revalidate`). All of them, whatever changed: the menu on every page
// lists the issues, the articles and the CMS pages, and the colour and the
// heroes' texts are everywhere too
export async function POST(request: NextRequest) {
  const secret = process.env.SANITY_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "SANITY_WEBHOOK_SECRET is not set" },
      { status: 500 },
    );
  }

  try {
    // Signed with the webhook's "Secret". `true`: waits a few seconds, so
    // Sanity's CDN has the change before the pages ask for it
    const { isValidSignature, body } = await parseBody<{ _type?: string }>(
      request,
      secret,
      true,
    );
    if (!isValidSignature) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }
    revalidatePath("/", "layout");
    return NextResponse.json({ revalidated: true, type: body?._type });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
