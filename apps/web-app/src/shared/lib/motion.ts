import { type RefObject, useLayoutEffect, useRef } from "react";

const slideTiming: KeyframeAnimationOptions = {
  duration: 200,
  easing: "ease-out",
};

/**
 * Slides the children of a list to their new places when their order changes.
 * The list must be positioned, such as with `relative`.
 */
export function useSlideOnMove<
  List extends HTMLElement,
>(): RefObject<List | null> {
  const list = useRef<List>(null);
  const previousTops = useRef(new Map<Element, number>());

  useLayoutEffect(() => {
    const tops = new Map<Element, number>();
    for (const item of list.current?.children ?? []) {
      if (!(item instanceof HTMLElement)) continue;
      const top = item.offsetTop;
      tops.set(item, top);
      const previousTop = previousTops.current.get(item);
      if (previousTop !== undefined && previousTop !== top) {
        slide(item, { transform: `translateY(${previousTop - top}px)` });
      }
    }
    previousTops.current = tops;
  });

  return list;
}

/**
 * Slides an element from the place of the one it replaces, such as the marker of
 * the selected tab. The element must fill its positioned parent.
 */
export function useSlideFromPrevious<Marker extends HTMLElement>(
  value: string,
): RefObject<Marker | null> {
  const marker = useRef<Marker>(null);
  const previous = useRef<{ left: number; width: number }>(undefined);

  useLayoutEffect(() => {
    const parent = marker.current?.parentElement;
    if (!marker.current || !parent) return;
    const { offsetLeft: left, offsetWidth: width } = parent;
    if (previous.current && previous.current.left !== left) {
      slide(marker.current, {
        transform: `translateX(${previous.current.left - left}px)`,
        width: `${previous.current.width}px`,
      });
    }
    previous.current = { left, width };
  }, [value]);

  return marker;
}

function slide(element: HTMLElement, from: Keyframe): void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  element.animate([from, {}], slideTiming);
}
