"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

function InteractionLoadingIndicatorContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const [visible, setVisible] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const observer = useRef<MutationObserver | null>(null);

  const stopObserving = useCallback(() => {
    if (timeout.current) clearTimeout(timeout.current);
    observer.current?.disconnect();
    timeout.current = null;
    observer.current = null;
    setVisible(false);
  }, []);

  const showFor = useCallback((duration: number) => {
    if (timeout.current) clearTimeout(timeout.current);
    observer.current?.disconnect();
    observer.current = null;
    setVisible(true);
    timeout.current = setTimeout(() => {
      setVisible(false);
      timeout.current = null;
    }, duration);
  }, []);

  useEffect(() => {
    stopObserving();
  }, [pathname, queryString, stopObserving]);

  const showForControl = useCallback(
    (control: HTMLElement) => {
      if (timeout.current) clearTimeout(timeout.current);
      observer.current?.disconnect();
      observer.current = null;
      setVisible(true);
      timeout.current = setTimeout(() => {
        timeout.current = null;
        if (
          !(
            (control instanceof HTMLButtonElement ||
              control instanceof HTMLInputElement) &&
            control.disabled
          )
        ) {
          showFor(650);
          return;
        }

        const controlObserver = new MutationObserver(() => {
          if (control.disabled) return;
          controlObserver.disconnect();
          observer.current = null;
          if (timeout.current) clearTimeout(timeout.current);
          timeout.current = null;
          setVisible(false);
        });
        observer.current = controlObserver;
        controlObserver.observe(control, {
          attributes: true,
          attributeFilter: ["disabled"],
        });
        timeout.current = setTimeout(stopObserving, 15000);
      }, 0);
    },
    [showFor, stopObserving],
  );

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const link = target.closest("a[href]");
      if (link instanceof HTMLAnchorElement && !link.hasAttribute("download")) {
        if (link.target && link.target !== "_self") {
          showFor(650);
          return;
        }

        const destination = new URL(link.href, window.location.href);
        const changesLocation =
          destination.origin !== window.location.origin ||
          destination.pathname !== window.location.pathname ||
          destination.search !== window.location.search;
        showFor(changesLocation ? 8000 : 650);
        return;
      }

      const control = target.closest(
        'button:not(:disabled), [role="button"]:not([aria-disabled="true"]), input[type="button"]:not(:disabled), input[type="reset"]:not(:disabled)',
      );
      if (!(control instanceof HTMLElement)) return;
      if (
        control instanceof HTMLButtonElement &&
        control.type === "submit"
      ) {
        return;
      }

      showForControl(control);
    }

    function handleSubmit(event: SubmitEvent) {
      const submitter = event.submitter;
      if (submitter instanceof HTMLElement) {
        showForControl(submitter);
      } else {
        showFor(650);
      }
    }

    document.addEventListener("click", handleClick, true);
    document.addEventListener("submit", handleSubmit, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
      document.removeEventListener("submit", handleSubmit, true);
      if (timeout.current) clearTimeout(timeout.current);
      observer.current?.disconnect();
    };
  }, [showFor, showForControl]);

  if (!visible) return null;

  return (
    <div
      aria-atomic="true"
      aria-live="polite"
      className="interaction-loading-indicator"
      role="status"
    >
      <span aria-hidden="true" className="interaction-loading-indicator__spinner" />
      <span>Loading…</span>
    </div>
  );
}

export default function InteractionLoadingIndicator() {
  return (
    <Suspense fallback={null}>
      <InteractionLoadingIndicatorContent />
    </Suspense>
  );
}
