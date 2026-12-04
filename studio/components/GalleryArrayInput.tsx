import React, { useEffect, useRef } from "react";
import type { ArrayOfObjectsInputProps } from "sanity";

export function GalleryArrayInput(props: ArrayOfObjectsInputProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const count = Array.isArray(props.value) ? props.value.length : 0;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const expandAll = () => {
      const buttons = el.querySelectorAll<HTMLButtonElement>("button");
      for (const btn of buttons) {
        if (/^Show all \d+ items?$/i.test(btn.textContent?.trim() || "")) {
          btn.click();
          return true;
        }
      }
      return false;
    };

    if (expandAll()) return;

    const observer = new MutationObserver(() => {
      if (expandAll()) {
        observer.disconnect();
      }
    });

    observer.observe(el, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [count]);

  return <div ref={containerRef}>{props.renderDefault(props)}</div>;
}
