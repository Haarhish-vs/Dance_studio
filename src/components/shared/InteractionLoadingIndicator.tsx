"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import PageLoadingSkeleton from "@/components/shared/PageLoadingSkeleton";

function InteractionLoadingIndicatorContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const [visible, setVisible] = useState(false);
  const [navigationPending, setNavigationPending] = useState(false);
  const [position, setPosition] = useState({ top: 8, left: 8 });
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navigationTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const observer = useRef<MutationObserver | null>(null);
  const navigationPendingRef = useRef(false);

  const showNavigation = useCallback(() => {
    if (navigationTimeout.current) clearTimeout(navigationTimeout.current);
    navigationPendingRef.current = true;
    setVisible(false);
    setNavigationPending(true);
    navigationTimeout.current = setTimeout(() => {
      navigationPendingRef.current = false;
      setNavigationPending(false);
      navigationTimeout.current = null;
    }, 8000);
  }, []);

  const showFor = useCallback((duration: number, control: HTMLElement) => {
    const bounds = control.getBoundingClientRect();
    setPosition({
      top: Math.max(8, Math.min(bounds.top - 44, window.innerHeight - 44)),
      left: Math.max(
        8,
        Math.min(
          bounds.left + bounds.width / 2 - 60,
          window.innerWidth - 132,
        ),
      ),
    });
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
    if (!navigationPendingRef.current) return;
    if (navigationTimeout.current) clearTimeout(navigationTimeout.current);
    navigationTimeout.current = setTimeout(() => {
      navigationPendingRef.current = false;
      setNavigationPending(false);
      navigationTimeout.current = null;
    }, 350);
  }, [pathname, queryString]);

  const showForControl = useCallback(
    (control: HTMLElement) => {
      const bounds = control.getBoundingClientRect();
      setPosition({
        top: Math.max(8, Math.min(bounds.top - 44, window.innerHeight - 44)),
        left: Math.max(
          8,
          Math.min(
            bounds.left + bounds.width / 2 - 60,
            window.innerWidth - 132,
          ),
        ),
      });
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
          showFor(650, control);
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
        timeout.current = setTimeout(() => {
          controlObserver.disconnect();
          observer.current = null;
          setVisible(false);
          timeout.current = null;
        }, 15000);
      }, 0);
    },
    [showFor],
  );

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const link = target.closest("a[href]");
      if (link instanceof HTMLAnchorElement && !link.hasAttribute("download")) {
        const destination = new URL(link.href, window.location.href);
        const changesLocation =
          destination.pathname !== window.location.pathname ||
          destination.search !== window.location.search;
        if (
          !link.target &&
          destination.origin === window.location.origin &&
          changesLocation
        ) {
          showNavigation();
        } else if (
          (link.target && link.target !== "_self") ||
          destination.origin !== window.location.origin
        ) {
          showForControl(link);
        }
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
      } else if (event.target instanceof HTMLElement) {
        showForControl(event.target);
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
  }, [showForControl, showNavigation]);

  if (navigationPending) {
    return (
      <div
        aria-label="Loading page"
        className="navigation-loading-overlay"
        role="status"
      >
        <PageLoadingSkeleton />
      </div>
    );
  }
  if (!visible) return null;

  return (
    <div
      aria-atomic="true"
      aria-live="polite"
      className="interaction-loading-indicator"
      role="status"
      style={{ top: position.top, left: position.left }}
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
