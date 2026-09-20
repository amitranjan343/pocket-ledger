import { useCallback, useEffect, useMemo, useState } from "react";

export interface TimedMessage {
  text: string;
  tone: "success" | "error";
}

export const useTimedMessage = (durationMs: number) => {
  const [message, setMessage] = useState<TimedMessage | null>(null);

  useEffect(() => {
    if (!message) {
      return;
    }

    const timeout = setTimeout(() => setMessage(null), durationMs);
    return () => clearTimeout(timeout);
  }, [durationMs, message]);

  const clearMessage = useCallback(() => setMessage(null), []);

  return useMemo(
    () => ({
      message,
      setMessage,
      clearMessage,
    }),
    [clearMessage, message],
  );
};
