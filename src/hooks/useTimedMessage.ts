import { useEffect, useState } from "react";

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

  return {
    message,
    setMessage,
    clearMessage: () => setMessage(null),
  };
};
