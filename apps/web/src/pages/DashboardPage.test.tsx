import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { DashboardPage } from "./DashboardPage";

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("../lib/api", () => ({ default: { get } }));
vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({ isAuthenticated: true, user: { id: "me", email: "sam@fanshaweonline.ca", role: "STUDENT", profile: { displayName: "Sam Student" } }, logout: () => {} }),
}));
vi.mock("../context/SocketContext", () => ({ useSocket: () => ({ unreadTotal: 2, requestCount: 1 }) }));
vi.mock("../components/ThemeToggle", () => ({ ThemeToggle: () => null }));
vi.mock("../components/Logo", () => ({ Logo: () => <span>campus-hub</span> }));

const future = new Date(Date.now() + 86_400_000).toISOString();
const member = (id: string, displayName: string) => ({ id, displayName, avatarUrl: null });

function respond(overrides: Partial<Record<string, unknown>> = {}) {
  const data: Record<string, unknown> = {
    "/conversations": [
      { id: "dm1", type: "DIRECT", name: "Alex", status: "ACCEPTED", isRequest: false, blockedByMe: false, studyGroupId: null, members: [member("me", "Sam"), member("a", "Alex")], lastMessage: { text: "Still selling?", senderId: "a", createdAt: future }, unreadCount: 2, updatedAt: future },
      { id: "g1", type: "GROUP", name: "INFO-3150 crew", status: "ACCEPTED", isRequest: false, blockedByMe: false, studyGroupId: "sg1", members: [member("me", "Sam"), member("b", "Bo")], lastMessage: null, unreadCount: 0, updatedAt: future },
    ],
    "/listings": [{ id: "l1", title: "Calculus textbook", description: "", priceCents: 4500, condition: "GOOD", status: "ACTIVE", createdAt: future, category: { id: "c", name: "Books", slug: "books" }, images: [], seller: { id: "me" } }],
    "/events/saved": [{ id: "e1", organizerId: "o", title: "Hack night", description: "", startsAt: future, endsAt: null, location: "T building", imageUrl: null, status: "PUBLISHED", isRsvped: true }],
    "/lost-found": [],
    ...overrides,
  };
  get.mockImplementation(async (url: string) => {
    const body = data[url];
    if (body === "FAIL") throw new Error("down");
    return { data: body ?? [], headers: {} };
  });
}

afterEach(() => { cleanup(); get.mockReset(); });

describe("dashboard", () => {
  it("greets the student and gathers their activity", async () => {
    respond();
    render(<MemoryRouter><DashboardPage /></MemoryRouter>);
    expect(screen.getByRole("heading", { level: 1, name: "Sam" })).toBeTruthy();

    const messages = within(screen.getByRole("region", { name: "Recent messages" }));
    expect((await messages.findByRole("link", { name: /Alex/ })).getAttribute("href")).toBe("/messages/dm1");
    expect(messages.queryByText("INFO-3150 crew")).toBeNull();

    const groups = within(screen.getByRole("region", { name: "Your study groups" }));
    expect((await groups.findByRole("link", { name: /INFO-3150 crew/ })).getAttribute("href")).toBe("/study-groups/sg1");

    expect(await screen.findByText("Calculus textbook")).toBeTruthy();
    expect(await screen.findByText("Hack night")).toBeTruthy();
    expect(await screen.findByText(/You haven't reported anything/)).toBeTruthy();
    expect(get).toHaveBeenCalledWith("/lost-found", { params: { mine: "true" } });
    expect(get).toHaveBeenCalledWith("/listings", { params: { mine: "true", limit: 4 } });
  });

  it("keeps the other panels working when one request fails", async () => {
    respond({ "/listings": "FAIL" });
    render(<MemoryRouter><DashboardPage /></MemoryRouter>);
    expect(await screen.findByText("Couldn't load this right now.")).toBeTruthy();
    expect(await screen.findByText("Hack night")).toBeTruthy();
  });
});
