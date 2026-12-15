"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "./ui/button";

// In place of a password protected page, until its password is given
export default function PasswordForm({
  action,
}: {
  action: (
    state: { wrong: boolean },
    form: FormData,
  ) => Promise<{ wrong: boolean }>;
}) {
  const t = useTranslations("Page");
  const [{ wrong }, submit, pending] = useActionState(action, { wrong: false });
  return (
    <form
      action={submit}
      className="flex max-w-sm flex-col items-start gap-y-5 font-baskervilleNeoText text-2"
    >
      <p>{t("protected")}</p>
      <label className="flex w-full flex-col gap-y-2">
        {t("password")}
        {/* As the checkout's fields */}
        <input
          type="password"
          name="password"
          required
          autoComplete="off"
          aria-invalid={wrong}
          className="w-full border border-foreground bg-transparent px-3 py-2 outline-none focus-visible:ring-1 focus-visible:ring-foreground aria-invalid:border-primary"
        />
      </label>
      {wrong && (
        <p role="alert" className="text-primary">
          {t("wrong")}
        </p>
      )}
      <Button type="submit" size="pill" disabled={pending}>
        {t("open")}
      </Button>
    </form>
  );
}
