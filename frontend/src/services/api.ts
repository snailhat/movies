const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";

export interface MovieResult {
  id: number;
  title: string;
  overview: string;
  release_date: string;
  poster_path: string | null;
  vote_average: number;
}

export interface SearchResponse {
  page: number;
  results: MovieResult[];
  total_pages: number;
  total_results: number;
}

export interface CastMember {
  name: string;
  character: string;
}

export interface CrewMember {
  name: string;
  job: string;
}

export interface CreditsResponse {
  id: number;
  cast: CastMember[];
  crew: CrewMember[];
}

export async function searchMovies(query: string): Promise<SearchResponse> {
  const response = await fetch(`${API_BASE}/search/movie?query=${encodeURIComponent(query)}`);
  if (!response.ok) {
    throw new Error("Failed to search movies");
  }
  return response.json();
}

export async function getCredits(movieId: number): Promise<CreditsResponse> {
  const response = await fetch(`${API_BASE}/movie/${movieId}/credits`);
  if (!response.ok) {
    throw new Error("Failed to fetch credits");
  }
  return response.json();
}
