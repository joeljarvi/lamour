import { useEffect, useState } from "react";
import {
  useDocumentOperation,
  type DocumentActionComponent,
} from "sanity";

type OrderDoc = { status?: string };

// "Mark as shipped" on an order (once it's packed and posted, or picked
// up): status → shipped, with the time; saved and published at once
// (Sanity's "set and publish" pattern). On a shipped order: "Mark as not
// shipped", to undo it
export const MarkShippedAction: DocumentActionComponent = (props) => {
  const { patch, publish } = useDocumentOperation(props.id, props.type);
  const [saving, setSaving] = useState(false);
  const doc = (props.draft ?? props.published) as OrderDoc | null;
  const shipped = doc?.status === "shipped";

  // Done once the draft is published (gone)
  useEffect(() => {
    if (saving && !props.draft) setSaving(false);
  }, [saving, props.draft]);

  return {
    label: saving
      ? "Saving…"
      : shipped
        ? "Mark as not shipped"
        : "Mark as shipped",
    tone: shipped ? "default" : "positive",
    disabled: saving || !doc,
    onHandle: () => {
      setSaving(true);
      patch.execute(
        shipped
          ? [{ set: { status: "new" } }, { unset: ["shippedAt"] }]
          : [
              {
                set: {
                  status: "shipped",
                  shippedAt: new Date().toISOString(),
                },
              },
            ],
      );
      publish.execute();
      props.onComplete();
    },
  };
};
