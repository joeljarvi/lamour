import { useState, type CSSProperties, type FormEvent } from "react";
import { useClient } from "sanity";
import { useRouter } from "sanity/router";
import { PAGE_ID_PREFIX, slugify } from "../lib/customPages";

const FIELD: CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: "8px 10px",
  font: "inherit",
  color: "inherit",
  background: "transparent",
  border: "1px solid color-mix(in srgb, currentColor 30%, transparent)",
  borderRadius: 3,
};
const LABEL: CSSProperties = { display: "grid", gap: 8 };

// "New page": the new page's name, whether it's in the menu and password protected;
// then its draft opens. The draft is made here, not with the Studio's own
// "Create", to give it a private id (PAGE_ID_PREFIX)
export function NewPage() {
  const client = useClient({ apiVersion: "2024-01-01" });
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [inMenu, setInMenu] = useState(true);
  const [locked, setLocked] = useState(false);
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const id = `${PAGE_ID_PREFIX}${crypto.randomUUID()}`;
    const name = title.trim();
    try {
      await client.create({
        _id: `drafts.${id}`,
        _type: "page",
        title: name,
        slug: { _type: "slug", current: slugify(name) },
        showInMenu: inMenu,
        passwordProtected: locked,
        ...(locked && { password: password.trim() }),
      });
      router.navigateIntent("edit", { id, type: "page" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't make the page");
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={create}
      style={{
        display: "grid",
        gap: 24,
        maxWidth: 480,
        padding: 24,
        fontFamily: "system-ui, sans-serif",
        fontSize: 14,
      }}
    >
      <label style={LABEL}>
        <strong>Title</strong>
        <input
          required
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          style={FIELD}
        />
        <span style={{ opacity: 0.7 }}>Address: /{slugify(title) || "…"}</span>
      </label>
      <div style={LABEL}>
        <label style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <input
            type="checkbox"
            checked={inMenu}
            onChange={(e) => setInMenu(e.target.checked)}
          />
          <strong>Show in main menu</strong>
        </label>
        <span style={{ opacity: 0.7 }}>
          {inMenu
            ? "Below “Prenumerera”, once it’s published."
            : "A secret page: only those who have its address find it."}
        </span>
      </div>
      <label style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <input
          type="checkbox"
          checked={locked}
          onChange={(e) => setLocked(e.target.checked)}
        />
        <strong>Password protected</strong>
      </label>
      {locked && (
        <label style={LABEL}>
          <strong>Password</strong>
          <input
            required
            // Nothing but spaces won't do
            pattern=".*\S.*"
            autoComplete="off"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={FIELD}
          />
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <button
        type="submit"
        disabled={saving}
        style={{ ...FIELD, cursor: "pointer", fontWeight: 600 }}
      >
        {saving ? "Creating…" : "Create page"}
      </button>
    </form>
  );
}
