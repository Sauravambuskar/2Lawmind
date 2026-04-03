import { useState, useEffect } from "react";

export function useMinLoader(isLoading: boolean, minDuration = 2000) {
  const [showLoader, setShowLoader] = useState(true);

  useEffect(() => {
    if (isLoading) {
      setShowLoader(true);
      return;
    }

    const timer = setTimeout(() => setShowLoader(false), minDuration);
    return () => clearTimeout(timer);
  }, [isLoading, minDuration]);

  return showLoader;
}
