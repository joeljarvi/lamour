import "server-only";
import { client } from "./client";

// Sanity with write access, server only: for the Stripe webhook to save
// orders. Needs SANITY_API_WRITE_TOKEN (sanity.io/manage → the project →
// API → Tokens → Add API token, permission "Editor"). Null when not set,
// so the webhook can say so
export const writeClient = process.env.SANITY_API_WRITE_TOKEN
  ? client.withConfig({
      token: process.env.SANITY_API_WRITE_TOKEN,
      useCdn: false,
    })
  : null;
