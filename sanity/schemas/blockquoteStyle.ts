import { createElement, type ReactNode } from "react";

// The "Blockquote" text style, with its own preview in the Studio's editor:
// Sanity's built-in one puts a <div> inside a <p>, which React warns about
// (a hydration error) every time a blockquote is shown. A plain
// <blockquote> with a line on its left instead
function BlockquotePreview(props: { children?: ReactNode }) {
  return createElement(
    "blockquote",
    {
      style: {
        margin: 0,
        paddingLeft: "0.75em",
        borderLeft: "2px solid currentColor",
        opacity: 0.8,
      },
    },
    props.children,
  );
}

export const blockquoteStyle = {
  title: "Blockquote",
  value: "blockquote",
  component: BlockquotePreview,
};
