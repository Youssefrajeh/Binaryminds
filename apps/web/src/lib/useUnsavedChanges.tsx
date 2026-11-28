import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { ConfirmDialog } from "../components/ConfirmDialog";

/**
 * Protects a form with unsaved changes. Closing or reloading the tab gets the
 * browser's own prompt; clicking a link inside the app opens our dialog first.
 * The app uses a plain BrowserRouter (no data-router blocker), so in-app links
 * are caught with a capture-phase click listener before React Router sees them.
 *
 * Returns the dialog; render it anywhere in the page.
 */
export function useUnsavedChanges(dirty: boolean, message: ReactNode = "Changes you haven't saved will be lost."): ReactNode {
  const navigate = useNavigate();
  const [pendingPath, setPendingPath] = useState<string | null>(null);

  useEffect(() => {
    if (!dirty) return;

    function onBeforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault();
      // Older browsers need returnValue set to show the prompt
      e.returnValue = "";
    }

    function onClick(e: MouseEvent) {
      // Leave new-tab clicks, downloads and already-handled clicks alone
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      const path = `${url.pathname}${url.search}${url.hash}`;
      if (path === `${window.location.pathname}${window.location.search}${window.location.hash}`) return;
      e.preventDefault();
      e.stopPropagation();
      setPendingPath(path);
    }

    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);

  return (
    <ConfirmDialog
      open={pendingPath !== null}
      title="Leave this page?"
      confirmLabel="Leave page"
      cancelLabel="Keep editing"
      onConfirm={() => {
        const path = pendingPath;
        setPendingPath(null);
        if (path) navigate(path);
      }}
      onCancel={() => setPendingPath(null)}
    >
      {message}
    </ConfirmDialog>
  );
}
