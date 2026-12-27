import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getCredits, searchMovies } from "../services/api";
import Compare from "./Compare";

vi.mock("../services/api", () => ({
  searchMovies: vi.fn(),
  searchTV: vi.fn(),
  getCredits: vi.fn(),
  getTVAggregateCredits: vi.fn(),
}));

const mockSearchMovies = vi.mocked(searchMovies);
const mockGetCredits = vi.mocked(getCredits);

beforeEach(() => {
  vi.clearAllMocks();
  mockSearchMovies.mockResolvedValue({
    page: 1,
    results: [
      {
        id: 11,
        title: "Movie One",
        overview: "",
        release_date: "2000-01-01",
        poster_path: null,
        vote_average: 0,
      },
      {
        id: 22,
        title: "Movie Two",
        overview: "",
        release_date: "2001-01-01",
        poster_path: null,
        vote_average: 0,
      },
    ],
    total_pages: 1,
    total_results: 2,
  });
  mockGetCredits.mockImplementation(async (id: number) =>
    id === 11
      ? {
          id: 11,
          cast: [
            { name: "Shared Person", character: "One" },
            { name: "Only One", character: "Two" },
          ],
          crew: [{ name: "Shared Crew", job: "Director" }],
        }
      : {
          id: 22,
          cast: [
            { name: "Shared Person", character: "Two" },
            { name: "Only Two", character: "Three" },
          ],
          crew: [{ name: "Shared Crew", job: "Writer" }],
        },
  );
});

describe("Compare", () => {
  it("renders the compare page heading", () => {
    render(
      <MemoryRouter initialEntries={["/compare"]}>
        <Compare />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 2, name: /compare cast and crew/i })).toBeDefined();
  });

  it("starts with the compare button disabled", () => {
    render(
      <MemoryRouter initialEntries={["/compare"]}>
        <Compare />
      </MemoryRouter>,
    );
    const compareButton = screen.getByRole("button", { name: /compare all titles/i });
    expect((compareButton as HTMLButtonElement).disabled).toBe(true);
  });

  it("finds cast and crew common to both selected movies", async () => {
    render(
      <MemoryRouter initialEntries={["/compare"]}>
        <Compare />
      </MemoryRouter>,
    );

    const searchInputs = screen.getAllByLabelText(/search title/i);
    fireEvent.change(searchInputs[0], { target: { value: "Movie One" } });
    fireEvent.change(searchInputs[1], { target: { value: "Movie Two" } });
    const searchButtons = screen.getAllByRole("button", { name: /search/i });
    fireEvent.click(searchButtons[0]);
    fireEvent.click(searchButtons[1]);
    await waitFor(() => expect(mockSearchMovies).toHaveBeenCalledTimes(2));

    const selects = document.querySelectorAll("select");
    expect(selects).toHaveLength(2);
    fireEvent.change(selects[0] as HTMLSelectElement, {
      target: { value: "11" },
    });
    fireEvent.change(selects[1] as HTMLSelectElement, {
      target: { value: "22" },
    });

    fireEvent.click(screen.getByRole("button", { name: /compare all titles/i }));
    await waitFor(() => expect(screen.getByText("Shared Person")).toBeDefined());
    expect(screen.getByText("Shared Crew")).toBeDefined();
    expect(screen.getByText(/as One/)).toBeDefined();
    expect(screen.getByText(/Director/)).toBeDefined();
    expect(mockGetCredits).toHaveBeenCalledTimes(2);
  });
});
