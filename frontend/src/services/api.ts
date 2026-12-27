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

export interface TVResult {
  id: number;
  name: string;
  overview: string;
  first_air_date: string;
  poster_path: string | null;
  vote_average: number;
}

export interface TVSearchResponse {
  page: number;
  results: TVResult[];
  total_pages: number;
  total_results: number;
}

export interface BasePerson {
  id: number;
  name: string;
  birthday: string | null;
  age: number | null;
  profile_path: string | null;
}

export interface AgedCastMember extends BasePerson {
  character: string | null;
  order: number;
}

export interface AgedCrewMember extends BasePerson {
  job: string | null;
  department: string | null;
}

export interface AgesResponse {
  id: number;
  title: string;
  release_date: string | null;
  first_air_date: string | null;
  cast: AgedCastMember[];
  crew: AgedCrewMember[];
}

export interface CastMember {
  id?: number;
  name: string;
  character: string;
  birthday?: string | null;
  age?: number | null;
  profile_path?: string | null;
}

export interface CrewMember {
  id?: number;
  name: string;
  job: string;
  department?: string | null;
  birthday?: string | null;
  age?: number | null;
  profile_path?: string | null;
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

export async function searchTV(query: string): Promise<TVSearchResponse> {
  const response = await fetch(`${API_BASE}/search/tv?query=${encodeURIComponent(query)}`);
  if (!response.ok) {
    throw new Error("Failed to search TV shows");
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

export async function getTVAggregateCredits(tvId: number): Promise<CreditsResponse> {
  const response = await fetch(`${API_BASE}/tv/${tvId}/aggregate_credits`);
  if (!response.ok) {
    throw new Error("Failed to fetch TV credits");
  }
  return response.json();
}

export async function getMovieAges(movieId: number): Promise<AgesResponse> {
  const response = await fetch(`${API_BASE}/movie/${movieId}/ages`);
  if (!response.ok) {
    throw new Error("Failed to fetch movie ages");
  }
  return response.json();
}

export async function getTVAges(tvId: number): Promise<AgesResponse> {
  const response = await fetch(`${API_BASE}/tv/${tvId}/ages`);
  if (!response.ok) {
    throw new Error("Failed to fetch TV ages");
  }
  return response.json();
}
