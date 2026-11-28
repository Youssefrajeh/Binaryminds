import { createElement } from "react";
import { afterEach, beforeEach } from "vitest";
import { cleanup, configure, render } from "@testing-library/react";
import { Toaster } from "../components/Toaster";
import { resetToasts } from "../lib/toast";

// findBy* and waitFor give up after 1 second by default. When the machine is
// busy (the full suite in parallel, a dev server running), reading a file or
// rendering a page can take longer, and tests failed without any real bug.
configure({ asyncUtilTimeout: 5000 });

// The app mounts one <Toaster /> at the root; mount it for every test too so
// notifications raised by a page can be found with screen queries.
beforeEach(() => {
  render(createElement(Toaster));
});
// Vitest globals are off, so Testing Library cannot clean up on its own
afterEach(() => {
  cleanup();
  resetToasts();
  // Form drafts are kept in localStorage; never let one test see another's
  try {
    localStorage.clear();
  } catch {
    // storage unavailable in this environment
  }
});
