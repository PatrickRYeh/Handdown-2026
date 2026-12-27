import { useOptimistic, useState, useTransition } from "react";

/** An on/off button that changes at once, and goes back if saving fails. */
export function useToggle(saved: boolean, save: (on: boolean) => Promise<{ error?: string }>) {
  const [on, setOn] = useOptimistic(saved);
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  const toggle = () =>
    startTransition(async () => {
      setFailed(false);
      setOn(!on);
      const result = await save(!on).catch(() => ({ error: "offline" }));
      setFailed(!!result.error);
    });
  return { on, pending, failed, toggle };
}
