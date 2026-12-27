import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getMovieAges, searchMovies } from "../services/api";
import Age from "./Age";

vi.mock("../services/api", () => ({
  searchMovies: vi.fn(),
  searchTV: vi.fn(),
  getMovieAges: vi.fn(),
  getTVAges: vi.fn(),
}));

const mockSearchMovies = vi.mocked(searchMovies);
const mockGetMovieAges = vi.mocked(getMovieAges);

beforeEach(() => {
  vi.clearAllMocks();
  mockSearchMovies.mockResolvedValue({
    page: 1,
    results: [
      {
        id: 1,
        title: "The Movie",
        overview: "",
        release_date: "2000-01-01",
        poster_path: null,
        vote_average: 0,
      },
    ],
    total_pages: 1,
    total_results: 1,
  });
  mockGetMovieAges.mockResolvedValue({
    id: 1,
    title: "The Movie",
    release_date: "2000-01-01",
    first_air_date: null,
    cast: [
      {
        id: 7,
        name: "Ada Person",
        character: "The Hero",
        birthday: "1970-01-01",
        age: 30,
        profile_path: null,
        order: 0,
      },
    ],
    crew: [],
  });
});

describe("Age", () => {
  it("renders the age page heading", () => {
    render(
      <MemoryRouter initialEntries={["/age"]}>
        <Age />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 2, name: /how old were they/i })).toBeDefined();
  });

  it("searches for movies", async () => {
    render(
      <MemoryRouter initialEntries={["/age"]}>
        <Age />
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByLabelText(/movie title/i), {
      target: { value: "The Movie" },
    });
    fireEvent.click(screen.getByRole("button", { name: /search/i }));
    await waitFor(() => expect(mockSearchMovies).toHaveBeenCalledWith("The Movie"));
  });

  it("shows ages for the selected movie", async () => {
    render(
      <MemoryRouter initialEntries={["/age"]}>
        <Age />
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByLabelText(/movie title/i), {
      target: { value: "The Movie" },
    });
    fireEvent.click(screen.getByRole("button", { name: /search/i }));
    await waitFor(() => expect(mockSearchMovies).toHaveBeenCalled());

    const select = document.querySelector("select");
    expect(select).not.toBeNull();
    fireEvent.change(select as HTMLSelectElement, {
      target: { value: "1" },
    });
    await waitFor(() => expect(screen.getByText("Ada Person")).toBeDefined());
    expect(screen.getByText(/age 30/)).toBeDefined();
    expect(mockGetMovieAges).toHaveBeenCalledWith(1);
  });
});
