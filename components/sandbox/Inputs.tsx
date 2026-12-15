"use client";

import { useState } from "react";
import ActiveFilters from "@/components/ActiveFilters";
import PasswordForm from "@/components/PasswordForm";
import ShopFilterDrawer, { type ShopSort } from "@/components/ShopFilterDrawer";
import { Input, SEARCH_LOOK } from "@/components/ui/input";
import { Section, Specimen } from "./parts";

const NAMES = ["Anna Andersson", "Bo Berg", "Cecilia Ceder"];
// As the checkout's and the password form's
const FORM_FIELD =
  "w-full border border-foreground bg-transparent px-3 py-2 font-baskervilleNeoText text-2 outline-none focus-visible:ring-1 focus-visible:ring-foreground";
const GRID = "grid gap-5 lg:grid-cols-3";

export default function Inputs() {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<ShopSort>("latest");
  const [chosen, setChosen] = useState<string[]>([NAMES[0]]);
  const toggle = (name: string) =>
    setChosen((all) =>
      all.includes(name) ? all.filter((n) => n !== name) : [...all, name],
    );
  return (
    <Section id="inputs" title="Inputs">
      <Specimen name="Input" className={GRID}>
        <Input placeholder="Text" aria-label="Text" />
        <Input type="email" placeholder="E-mail" aria-label="E-mail" />
        <Input type="password" defaultValue="secret" aria-label="Password" />
        <Input type="number" defaultValue={3} aria-label="Number" />
        <Input type="file" aria-label="File" />
        <Input disabled placeholder="Disabled" aria-label="Disabled" />
        <Input aria-invalid defaultValue="Invalid" aria-label="Invalid" />
      </Specimen>
      <Specimen name="Input: search look" className={GRID}>
        <Input
          type="search"
          placeholder="Sök"
          aria-label="Sök"
          className={SEARCH_LOOK}
        />
      </Specimen>
      <Specimen name="Form field" note="checkout, password" className={GRID}>
        <input
          className={FORM_FIELD}
          placeholder="E-post"
          aria-label="E-post"
        />
        <textarea className={FORM_FIELD} rows={3} aria-label="Meddelande" />
      </Specimen>
      <Specimen
        name="Radio, checkbox"
        className="flex gap-x-10 font-baskervilleNeoText text-2"
      >
        {["A", "B"].map((name, i) => (
          <label key={name} className="flex gap-x-3">
            <input type="radio" name="sandbox" defaultChecked={i === 0} />
            Radio {name}
          </label>
        ))}
        <label className="flex gap-x-3">
          <input type="checkbox" defaultChecked />
          Checkbox
        </label>
      </Specimen>
      <Specimen name="ActiveFilters">
        <ActiveFilters
          filters={chosen.map((name) => ({
            key: name,
            label: name,
            remove: () => toggle(name),
          }))}
          onClear={() => setChosen([])}
        />
      </Specimen>
      <Specimen name="ShopFilterDrawer" frame="h-[600px]">
        <ShopFilterDrawer
          open
          inline
          onClose={() => {}}
          query={query}
          setQuery={setQuery}
          sort={sort}
          setSort={setSort}
          contributors={NAMES}
          chosen={chosen}
          toggleContributor={toggle}
          clear={() => setChosen([])}
          resultCount={3}
        />
      </Specimen>
      <Specimen name="PasswordForm" note="any password is wrong here">
        <PasswordForm action={async () => ({ wrong: true })} />
      </Specimen>
    </Section>
  );
}
