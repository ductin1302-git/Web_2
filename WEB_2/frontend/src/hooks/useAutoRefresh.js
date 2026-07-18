import { useEffect, useRef } from "react";

function useAutoRefresh(callback, { enabled = true, intervalMs = 10000, runOnFocus = true } = {}) {
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) return undefined;

    const run = () => {
      if (document.visibilityState === "visible") callbackRef.current?.();
    };

    const intervalId = window.setInterval(run, intervalMs);
    const onVisibilityChange = () => {
      if (runOnFocus && document.visibilityState === "visible") run();
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", run);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", run);
    };
  }, [enabled, intervalMs, runOnFocus]);
}

export default useAutoRefresh;
