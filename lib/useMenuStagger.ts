import { useLayoutEffect, useRef } from "react";

// Between one row and the next (ms), all of them within STAGGER_MAX
// however many there are
const STAGGER = 35;
const STAGGER_MAX = 700;

// The menu's rows on screen, top to bottom, each with its line (what's on
// the same line goes together): its links, buttons and texts (data-menu-row:
// other rows), but not those folded away or scrolled out of their list
function rowsOf(menu: HTMLElement) {
  const selector = "a, button, p, [data-menu-row]";
  const rows = Array.from(menu.querySelectorAll<HTMLElement>(selector))
    .filter((el) => !el.parentElement?.closest(selector))
    .map((el) => ({ el, box: el.getBoundingClientRect() }))
    .filter(({ el, box }) => {
      let top = Math.max(0, box.top);
      let bottom = Math.min(window.innerHeight, box.bottom);
      for (
        let up = el.parentElement;
        up && menu.contains(up);
        up = up.parentElement
      ) {
        if (getComputedStyle(up).overflowY === "visible") continue;
        const clip = up.getBoundingClientRect();
        top = Math.max(top, clip.top);
        bottom = Math.min(bottom, clip.bottom);
      }
      return bottom - top > 1;
    })
    .sort((a, b) => a.box.top - b.box.top);
  let line = -1;
  let lineTop = -Infinity;
  return rows.map(({ el, box }) => {
    if (box.top - lineTop > 6) {
      line++;
      lineTop = box.top;
    }
    return { el, line };
  });
}

// The vertical menu opening and closing (`shut`) row by row, each
// there or gone at once (no fade): in from the top down, out from the
// bottom up, the menu hidden once they've all gone. Turned around halfway,
// only the rows that had changed change back. `onShown`: as
// it opens, once its rows are on the page. Not on load, and at once for
// those who prefer reduced motion
export function useMenuStagger(
  menuRef: React.RefObject<HTMLElement | null>,
  shut: boolean,
  onShown?: () => void,
) {
  const was = useRef(shut);
  const running = useRef<Animation[]>([]);
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu || was.current === shut) return;
    was.current = shut;

    const fromHidden = menu.hidden;
    menu.hidden = false;
    if (!shut) onShown?.();
    const stop = () => {
      running.current.forEach((a) => a.cancel());
      running.current = [];
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      stop();
      menu.hidden = shut;
      return;
    }

    const here = (el: HTMLElement) =>
      !fromHidden && getComputedStyle(el).visibility === "visible";
    const rows = rowsOf(menu).map((row) => ({ ...row, from: here(row.el) }));
    stop();
    const lines = [
      ...new Set(rows.filter((r) => r.from === shut).map((r) => r.line)),
    ];
    const step = Math.min(STAGGER, STAGGER_MAX / Math.max(1, lines.length));
    const animations = rows
      .filter((r) => r.from === shut)
      .map(({ el, line }) => {
        const n = lines.indexOf(line);
        // The old state kept until the row's turn, the new one from then
        // (step-start) until they're all done (fill)
        return el.animate(
          [
            { visibility: shut ? "visible" : "hidden" },
            { visibility: shut ? "hidden" : "visible" },
          ],
          {
            duration: 1,
            delay: Math.round((shut ? lines.length - 1 - n : n) * step),
            easing: "step-start",
            fill: "both",
          },
        );
      });
    running.current = animations;
    Promise.all(animations.map((a) => a.finished)).then(
      () => {
        if (shut) menu.hidden = true;
        stop();
      },
      // Turned around before it was done
      () => {},
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shut]);
}
