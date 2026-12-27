import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useState } from "react";
import {
  type CastMember,
  type CreditsResponse,
  type CrewMember,
  type SearchResponse,
  getCredits,
  searchMovies,
} from "../services/api";

export default function Compare() {
  const [title1, setTitle1] = useState("");
  const [title2, setTitle2] = useState("");
  const [movies1, setMovies1] = useState<SearchResponse["results"]>([]);
  const [movies2, setMovies2] = useState<SearchResponse["results"]>([]);
  const [selectedMovie1, setSelectedMovie1] = useState<SearchResponse["results"][0] | null>(null);
  const [selectedMovie2, setSelectedMovie2] = useState<SearchResponse["results"][0] | null>(null);
  const [credits1, setCredits1] = useState<CreditsResponse | null>(null);
  const [credits2, setCredits2] = useState<CreditsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch1 = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const results = await searchMovies(title1);
      setMovies1(results.results);
      setSelectedMovie1(null);
    } catch {
      setError("Failed to search for first movie");
    }
  };

  const handleSearch2 = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const results = await searchMovies(title2);
      setMovies2(results.results);
      setSelectedMovie2(null);
    } catch {
      setError("Failed to search for second movie");
    }
  };

  const handleCompare = async () => {
    if (!selectedMovie1 || !selectedMovie2) return;
    setLoading(true);
    setError(null);
    try {
      const [c1, c2] = await Promise.all([
        getCredits(selectedMovie1.id),
        getCredits(selectedMovie2.id),
      ]);
      setCredits1(c1);
      setCredits2(c2);
    } catch {
      setError("Failed to load credits");
    } finally {
      setLoading(false);
    }
  };

  const getCommonCast = (): CastMember[] => {
    if (!credits1 || !credits2) return [];
    const names2 = new Set(credits2.cast.map((c) => c.name));
    return credits1.cast.filter((c) => names2.has(c.name));
  };

  const getCommonCrew = (): CrewMember[] => {
    if (!credits1 || !credits2) return [];
    const names2 = new Set(credits2.crew.map((c) => c.name));
    return credits1.crew.filter((c) => names2.has(c.name));
  };

  return (
    <Container maxWidth="lg">
      <Box sx={{ my: 4 }}>
        <Typography variant="h2" component="h2" gutterBottom>
          Compare Movie Cast and Crew
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Stack spacing={3} direction={{ xs: "column", sm: "row" }}>
        <Box flex={1}>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <form onSubmit={handleSearch1}>
              <TextField
                label="First movie title"
                value={title1}
                onChange={(e) => setTitle1(e.target.value)}
                fullWidth
                margin="dense"
              />
              <Select
                label="First movie"
                value={selectedMovie1?.title || ""}
                onChange={(e) => {
                  const movie = movies1.find((m) => m.title === e.target.value);
                  setSelectedMovie1(movie ?? null);
                }}
                fullWidth
                margin="dense"
                disabled={movies1.length === 0}
              >
                {movies1.map((m) => (
                  <MenuItem key={m.id} value={m.title}>
                    {m.title} ({m.release_date?.slice(0, 4)})
                  </MenuItem>
                ))}
              </Select>
              <button type="submit" disabled={!title1}>
                Search
              </button>
            </form>
          </Box>
        </Box>
        <Box flex={1}>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <form onSubmit={handleSearch2}>
              <TextField
                label="Second movie title"
                value={title2}
                onChange={(e) => setTitle2(e.target.value)}
                fullWidth
                margin="dense"
              />
              <Select
                label="Second movie"
                value={selectedMovie2?.title || ""}
                onChange={(e) => {
                  const movie = movies2.find((m) => m.title === e.target.value);
                  setSelectedMovie2(movie ?? null);
                }}
                fullWidth
                margin="dense"
                disabled={movies2.length === 0}
              >
                {movies2.map((m) => (
                  <MenuItem key={m.id} value={m.title}>
                    {m.title} ({m.release_date?.slice(0, 4)})
                  </MenuItem>
                ))}
              </Select>
              <button type="submit" disabled={!title2}>
                Search
              </button>
            </form>
          </Box>
        </Box>
      </Stack>

      <Button
        variant="contained"
        onClick={handleCompare}
        disabled={loading || !selectedMovie1 || !selectedMovie2}
        sx={{ mt: 2 }}
        startIcon={loading ? <CircularProgress size={20} /> : undefined}
      >
        {loading ? "Comparing..." : "Compare Cast & Crew"}
      </Button>

      {(credits1 || credits2) && (
        <Box sx={{ mt: 4 }}>
          <Stack spacing={3}>
            <Box>
              <Typography variant="h3" component="h3" gutterBottom>
                Common Cast
              </Typography>
              {getCommonCast().length === 0 ? (
                <Typography color="text.secondary">No common cast members found.</Typography>
              ) : (
                <Stack spacing={1}>
                  {getCommonCast().map((c) => (
                    <Typography key={c.name + c.character} component="div">
                      {c.name} as {c.character}
                    </Typography>
                  ))}
                </Stack>
              )}
            </Box>
            <Box>
              <Typography variant="h3" component="h3" gutterBottom>
                Common Crew
              </Typography>
              {getCommonCrew().length === 0 ? (
                <Typography color="text.secondary">No common crew members found.</Typography>
              ) : (
                <Stack spacing={1}>
                  {getCommonCrew().map((c) => (
                    <Typography key={c.name + c.job} component="div">
                      {c.name} — {c.job}
                    </Typography>
                  ))}
                </Stack>
              )}
            </Box>
          </Stack>
        </Box>
      )}
    </Container>
  );
}
