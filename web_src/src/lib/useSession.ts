import { useEffect, useRef } from "react";
import { SessionTracker } from "../ml/session";

export function useSession(): SessionTracker {
  const ref = useRef<SessionTracker | null>(null);
  if (!ref.current) ref.current = new SessionTracker();
  useEffect(() => () => ref.current?.dispose(), []);
  return ref.current!;
}
