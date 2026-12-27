import ArrowBack from "@mui/icons-material/ArrowBack";
import {
  Alert,
  Avatar,
  Box,
  CircularProgress,
  Container,
  FormControl,
  FormLabel,
  IconButton,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Select,
  type SelectChangeEvent,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  type AgesResponse,
  getMovieAges,
  getTVAges,
  searchMovies,
  searchTV,
} from "../services/api";

type TitleChoice =
  | { kind: "movie"; id: number; title: string; release_date: string | null }
  | { kind: "tv"; id: number; name: string; first_air_date: string | null };

export default function Age() {
  const [kind, setKind] = useState<"movie" | "tv">("movie");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<TitleChoice[]>([]);
  const [selected, setSelected] = useState<TitleChoice | null>(null);
  const [ages, setAges] = useState<AgesResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const clearSelection = () => {
    setSelected(null);
    setAges(null);
    setError(null);
  };

  const handleKindChange = (_e: unknown, value: unknown) => {
    setKind(value as "movie" | "tv");
    clearSelection();
    setResults([]);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    clearSelection();
    setResults([]);
    try {
      if (kind === "movie") {
        const data = await searchMovies(query);
        setResults(
          data.results.map((m) => ({
            kind: "movie",
            id: m.id,
            title: m.title,
            release_date: m.release_date,
          })),
        );
      } else {
        const data = await searchTV(query);
        setResults(
          data.results.map((t) => ({
            kind: "tv",
            id: t.id,
            name: t.name,
            first_air_date: t.first_air_date,
          })),
        );
      }
    } catch {
      setError("Failed to search");
    }
  };

  const handleSelect = async (e: SelectChangeEvent) => {
    const choice = results.find((r) => String(r.id) === e.target.value);
    if (!choice) return;
    setSelected(choice);
    setAges(null);
    try {
      setLoading(true);
      const data =
        choice.kind === "movie" ? await getMovieAges(choice.id) : await getTVAges(choice.id);
      setAges(data);
    } catch {
      setError("Failed to calculate ages");
    } finally {
      setLoading(false);
    }
  };

  const itemLabel = (r: TitleChoice) =>
    r.kind === "movie"
      ? `${r.title} (${r.release_date?.slice(0, 4)})`
      : `${r.name} (${r.first_air_date?.slice(0, 4)})`;
  const onScreenDate = ages
    ? (ages.release_date ?? ages.first_air_date)
    : selected
      ? selected.kind === "movie"
        ? selected.release_date
        : selected.first_air_date
      : null;
  const dateLabel = ages
    ? ages.release_date
      ? "Released"
      : "First aired"
    : kind === "movie"
      ? "Release date"
      : "First air date";

  const initials = (name: string) =>
    name
      .split(/\s+/)
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

  const formatAge = (age: number | null) => (age != null ? `age ${age}` : "age unknown");

  return (
    <Container maxWidth="md">
      <Box sx={{ display: "flex", alignItems: "center", mb: 4 }}>
        <IconButton size="small" onClick={() => navigate("/")} aria-label="Back to home">
          <ArrowBack />
        </IconButton>
        <Box sx={{ flex: 1, textAlign: "center" }}>
          <Typography variant="h2" component="h2" gutterBottom>
            Age Calculator
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Calculate how old the cast and crew were when a movie or TV show was released.
          </Typography>
        </Box>
        <Box sx={{ width: 40 }} />
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <ToggleButtonGroup
        value={kind}
        exclusive
        onChange={handleKindChange}
        aria-label="movie or TV show"
      >
        <ToggleButton value="movie">Movie</ToggleButton>
        <ToggleButton value="tv">TV show</ToggleButton>
      </ToggleButtonGroup>

      <form onSubmit={handleSearch}>
        <Box sx={{ mt: 3, display: "flex", gap: 1, flexWrap: "wrap" }}>
          <TextField
            label={kind === "movie" ? "Movie title" : "TV show title"}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            fullWidth
            margin="dense"
            sx={{ xs: 12, sm: "auto" }}
          />
          <button type="submit">Search</button>
        </Box>
      </form>

      {results.length > 0 && (
        <Box sx={{ mt: 2, display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center" }}>
          <FormControl fullWidth disabled={results.length === 0} sx={{ xs: 12, sm: "auto" }}>
            <FormLabel>{kind === "movie" ? "Movie" : "TV show"}</FormLabel>
            <Select
              native
              value={selected ? (selected.kind === "movie" ? selected.title : selected.name) : ""}
              onChange={handleSelect}
            >
              {results.map((r) => (
                <option key={String(r.id)} value={String(r.id)}>
                  {itemLabel(r)}
                </option>
              ))}
            </Select>
          </FormControl>
        </Box>
      )}

      {loading && (
        <Box sx={{ mt: 2 }}>
          <CircularProgress />
        </Box>
      )}

      {ages && (
        <Box sx={{ mt: 4 }}>
          <Typography variant="h3" component="h3" gutterBottom>
            {ages.title}
          </Typography>
          <Typography color="text.secondary">
            {dateLabel}: {onScreenDate}
          </Typography>
          <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2" component="h4" gutterBottom>
              Cast
            </Typography>
            {ages.cast.length === 0 ? (
              <Typography color="text.secondary">No cast found.</Typography>
            ) : (
              <List dense>
                {ages.cast.map((person) => (
                  <ListItem key={person.id} sx={{ py: 1 }}>
                    <ListItemAvatar>
                      <Avatar>{initials(person.name)}</Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={person.name}
                      secondary={
                        <>
                          as {person.character} · {formatAge(person.age)} ·
                          {person.birthday ?? "birthday unknown"}
                        </>
                      }
                    />
                  </ListItem>
                ))}
              </List>
            )}
          </Box>
          <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2" component="h4" gutterBottom>
              Crew
            </Typography>
            {ages.crew.length === 0 ? (
              <Typography color="text.secondary">No crew found.</Typography>
            ) : (
              <List dense>
                {ages.crew.map((person) => (
                  <ListItem key={person.id} sx={{ py: 1 }}>
                    <ListItemAvatar>
                      <Avatar>{initials(person.name)}</Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={person.name}
                      secondary={
                        <>
                          {person.job}
                          {person.department ? ` · ${person.department}` : ""} ·
                          {formatAge(person.age)}
                        </>
                      }
                    />
                  </ListItem>
                ))}
              </List>
            )}
          </Box>
        </Box>
      )}
    </Container>
  );
}
