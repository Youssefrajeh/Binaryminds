import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router";
import { toast } from "./toast";

/**
 * Shows a message handed over in navigation state (e.g. "Event created") as a
 * toast once, then clears it from history so a refresh doesn't repeat it.
 */
export function useFlashToast(message: string | undefined) {
  const location = useLocation();
  const navigate = useNavigate();
  const shown = useRef<string | null>(null);

  useEffect(() => {
    if (!message || shown.current === location.key) return;
    shown.current = location.key;
    toast.success(message);
    navigate(`${location.pathname}${location.search}${location.hash}`, { replace: true, state: null });
  }, [message, location.key, location.pathname, location.search, location.hash, navigate]);
}
