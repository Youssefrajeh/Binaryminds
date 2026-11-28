import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";

vi.mock("../components/Nav", () => ({ Nav: () => <nav /> }));
const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("../lib/api", () => ({ default: { get } }));
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ user: { id: "me" } }) }));

const listing = {
  id: "l1",
  title: "Calculus textbook",
  description: "Barely used",
  priceCents: 4550,
  condition: "LIKE_NEW",
  createdAt: "2026-09-01T00:00:00Z",
  category: { id: "c1", name: "Books", slug: "books" },
  images: [],
  seller: { id: "u1" },
};

function mockApi(listings: unknown[] = [listing], hasMore = false) {
  get.mockImplementation((url: string) =>
    Promise.resolve({
      data: url === "/listings/categories" ? [{ id: "c1", name: "Books", slug: "books" }] : listings,
      headers: { "x-has-more": hasMore ? "true" : "false" },
    }),
  );
}

// MarketplacePage keeps a module-level cache, so load a fresh copy per test.
async function renderPage(url = "/marketplace") {
  const { MarketplacePage } = await import("./MarketplacePage");
  render(<MemoryRouter initialEntries={[url]}><MarketplacePage /></MemoryRouter>);
}

beforeEach(() => vi.resetModules());
afterEach(cleanup);

describe("MarketplacePage", () => {
  it("restores filters from the URL, so Back and shared links keep them", async () => {
    mockApi();
    await renderPage("/marketplace?category=c1&condition=LIKE_NEW&mine=true");
    await waitFor(() => expect(get).toHaveBeenCalledWith("/listings", { params: { categoryId: "c1", condition: "LIKE_NEW", mine: "true" } }));
    expect((screen.getByLabelText("My listings") as HTMLInputElement).checked).toBe(true);
  });

  it("removes a moderated listing from an already-loaded board", async () => {
    mockApi(); await renderPage();
    await screen.findByText("Calculus textbook");
    act(() => window.dispatchEvent(new CustomEvent("campushub:content-removed", { detail: { targetType: "LISTING", targetId: "l1" } })));
    expect(screen.queryByText("Calculus textbook")).toBeNull();
  });
  it("renders listings with formatted price and condition", async () => {
    mockApi();
    renderPage();
    expect(await screen.findByText("Calculus textbook")).toBeTruthy();
    expect(screen.getByText("$45.50")).toBeTruthy();
    expect(screen.getByText("LIKE NEW")).toBeTruthy();
  });

  it("loads categories into the filter", async () => {
    mockApi();
    renderPage();
    expect(await screen.findByRole("option", { name: "Books" })).toBeTruthy();
  });

  it("sends the condition filter to the API", async () => {
    mockApi();
    renderPage();
    await screen.findByText("Calculus textbook");
    const selects = screen.getAllByRole("combobox");
    fireEvent.change(selects[1], { target: { value: "GOOD" } });
    await waitFor(() =>
      expect(get).toHaveBeenCalledWith("/listings", { params: { condition: "GOOD" } }),
    );
  });

  it("sends min and max price to the API", async () => {
    mockApi();
    renderPage();
    await screen.findByText("Calculus textbook");
    fireEvent.change(screen.getByLabelText("Minimum price"), { target: { value: "10" } });
    fireEvent.change(screen.getByLabelText("Maximum price"), { target: { value: "50" } });
    await waitFor(() =>
      expect(get).toHaveBeenCalledWith("/listings", { params: { minPrice: "10", maxPrice: "50" } }),
    );
  });

  it("warns when the minimum price is above the maximum", async () => {
    mockApi();
    renderPage();
    await screen.findByText("Calculus textbook");
    fireEvent.change(screen.getByLabelText("Minimum price"), { target: { value: "80" } });
    fireEvent.change(screen.getByLabelText("Maximum price"), { target: { value: "20" } });
    expect(await screen.findByText(/cannot be higher/)).toBeTruthy();
  });

  it("loads the next page when Load more is clicked", async () => {
    mockApi([listing], true);
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Load more" }));
    await waitFor(() =>
      expect(get).toHaveBeenCalledWith("/listings", { params: { page: 2 } }),
    );
  });

  it("shows a listing once when a new post pushes it onto the next page", async () => {
    const second = { ...listing, id: "l2", title: "Desk lamp" };
    const third = { ...listing, id: "l3", title: "Bike lock" };
    // Page 1: l1, l2. Someone posts a listing, so page 2 starts with l2 again.
    get.mockImplementation((url: string, config?: { params?: { page?: number } }) => Promise.resolve({
      data: url === "/listings/categories" ? [] : config?.params?.page === 2 ? [second, third] : [listing, second],
      headers: { "x-has-more": config?.params?.page === 2 ? "false" : "true" },
    }));
    await renderPage();
    await screen.findByText("Desk lamp");

    fireEvent.click(await screen.findByRole("button", { name: "Load more" }));

    await screen.findByText("Bike lock");
    expect(screen.getAllByText("Desk lamp")).toHaveLength(1);
    expect(screen.getAllByText(/Calculus textbook|Desk lamp|Bike lock/)).toHaveLength(3);
  });

  it("hides Load more on the last page", async () => {
    mockApi([listing], false);
    renderPage();
    await screen.findByText("Calculus textbook");
    expect(screen.queryByRole("button", { name: "Load more" })).toBeNull();
  });

  it("shows an error when the request fails", async () => {
    get.mockImplementation((url: string) =>
      url === "/listings/categories"
        ? Promise.resolve({ data: [] })
        : Promise.reject({ response: { data: { error: "Boom" } } }),
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    renderPage();
    expect(await screen.findByText("Boom")).toBeTruthy();
  });
});
