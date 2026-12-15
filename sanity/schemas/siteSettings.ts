import { defineField, defineType } from "sanity";
import { HEX_COLOR } from "../../lib/hexColor";
import { ColorInput } from "../ColorInput";

// Settings for the whole site (one document)
export default defineType({
  name: "siteSettings",
  title: "Site Settings",
  type: "document",
  groups: [{ name: "colors", title: "Colors", default: true }],
  fields: [
    defineField({
      name: "primaryColor",
      title: "Primary color",
      type: "string",
      description:
        "Buttons, hovers and accents on the whole site, e.g. #6f0000. Empty: the built-in dark red",
      group: "colors",
      components: { input: ColorInput },
      validation: (r) =>
        r
          .regex(HEX_COLOR, { name: "hex color" })
          .error("Write the color as # and six digits, e.g. #6f0000"),
    }),
  ],
  preview: { prepare: () => ({ title: "Site Settings" }) },
});
