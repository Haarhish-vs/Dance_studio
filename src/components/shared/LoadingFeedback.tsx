"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

function LoadingFeedbackContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [navigationPending, setNavigationPending] = useState(false);
  const [requestPending, setRequestPending] = useState(false);
  const activeRequests = useRef(0);

  useEffect(() => {
    setNavigationPending(false);
  }, [pathname, searchParams]);

  useEffect(() => {
    function handleNavigationClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest("a[href]");
      if (
        !(link instanceof HTMLAnchorElement) ||
        link.hasAttribute("download") ||
        (link.target && link.target !== "_self")
      ) {
        return;
      }

      const destination = new URL(link.href, window.location.href);
      if (destination.origin !== window.location.origin) return;
      if (
        destination.pathname === window.location.pathname &&
        destination.search === window.location.search
      ) {
        return;
      }

      setNavigationPending(true);
    }

    document.addEventListener("click", handleNavigationClick, true);
    return () =>
      document.removeEventListener("click", handleNavigationClick, true);
  }, []);

  useEffect(() => {
    const originalFetch = window.fetch;
    const trackedFetch: typeof window.fetch = async (...args) => {
      activeRequests.current += 1;
      setRequestPending(true);
      try {
        return await originalFetch(...args);
      } finally {
        activeRequests.current -= 1;
        if (activeRequests.current === 0) setRequestPending(false);
      }
    };

    window.fetch = trackedFetch;
    return () => {
      if (window.fetch === trackedFetch) window.fetch = originalFetch;
    };
  }, []);

  if (!navigationPending && !requestPending) return null;

  return (
    <div className="loading-feedback" role="status" aria-live="polite">
      <div className="loading-feedback__card">
        <span aria-hidden="true" className="loading-feedback__spinner" />
        <span className="loading-feedback__brand">Sri Abinayas</span>
        <span className="loading-feedback__message">Please wait…</span>
      </div>
    </div>
  );
}

export default function LoadingFeedback() {
  return (
    <Suspense fallback={null}>
      <LoadingFeedbackContent />
    </Suspense>
  );
}
