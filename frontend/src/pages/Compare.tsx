import ArrowBack from "@mui/icons-material/ArrowBack";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  FormControl,
  FormLabel,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Paper,
  Select,
  type SelectChangeEvent,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  type CreditsResponse,
  getCredits,
  getTVAggregateCredits,
  searchMovies,
  searchTV,
} from "../services/api";

type TitleKind = "movie" | "tv";

interface SearchResult {
  id: number;
  title: string;
  year: string | null;
}

interface TitleInput {
  key: string;
  kind: TitleKind;
  query: string;
  results: SearchResult[];
  selected: { id: number; kind: TitleKind; title: string; year: string | null } | null;
}

const initialTitles: TitleInput[] = [
  { key: "1", kind: "movie", query: "", results: [], selected: null },
  { key: "2", kind: "movie", query: "", results: [], selected: null },
];

export default function Compare() {
  const [titles, setTitles] = useState<TitleInput[]>(initialTitles);
  const [creditsByKey, setCreditsByKey] = useState<Map<string, CreditsResponse>>(new Map());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const setKind = (index: number, kind: TitleKind) => {
    const key = titles[index].key;
    setTitles((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], kind, query: "", results: [], selected: null };
      return next;
    });
    setCreditsByKey((prev) => {
      const next = new Map(prev);
      next.delete(key);
      return next;
    });
  };

  const setQuery = (index: number, value: string) => {
    const key = titles[index].key;
    setTitles((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], query: value, results: [], selected: null };
      return next;
    });
    setCreditsByKey((prev) => {
      const next = new Map(prev);
      next.delete(key);
      return next;
    });
  };

  const handleSearch = async (index: number, e: React.FormEvent) => {
    e.preventDefault();
    const item = titles[index];
    setError(null);
    try {
      const data =
        item.kind === "movie" ? await searchMovies(item.query) : await searchTV(item.query);
      type RawResult = {
        id: number;
        title?: string;
        name?: string;
        release_date?: string | null;
        first_air_date?: string | null;
      };
      const results: SearchResult[] = (data.results as unknown as RawResult[]).map((t) => ({
        id: t.id,
        title: t.title ?? t.name ?? "",
        year: (t.release_date ?? t.first_air_date)?.slice(0, 4) ?? null,
      }));
      setTitles((prev) => {
        const next = [...prev];
        next[index] = { ...next[index], results, selected: null };
        return next;
      });
      setCreditsByKey((prev) => {
        const next = new Map(prev);
        next.delete(item.key);
        return next;
      });
    } catch {
      setError(`Failed to search for ${item.kind === "movie" ? "movie" : "TV show"}`);
    }
  };

  const handleSelect = (index: number, e: SelectChangeEvent) => {
    const item = titles[index];
    const choice = item.results.find((r) => String(r.id) === e.target.value);
    if (!choice) return;
    setTitles((prev) => {
      const next = [...prev];
      next[index] = {
        ...next[index],
        selected: { id: choice.id, kind: item.kind, title: choice.title, year: choice.year },
      };
      return next;
    });
    setCreditsByKey((prev) => {
      const next = new Map(prev);
      next.delete(item.key);
      return next;
    });
  };

  const handleAdd = () => {
    setTitles((prev) => [
      ...prev,
      { key: crypto.randomUUID(), kind: "movie", query: "", results: [], selected: null },
    ]);
  };

  const handleRemove = (key: string) => {
    if (titles.length <= 2) return;
    setTitles((prev) => prev.filter((t) => t.key !== key));
    setCreditsByKey((prev) => {
      const next = new Map(prev);
      next.delete(key);
      return next;
    });
  };

  const handleCompare = async () => {
    const selectedTitles = titles.filter(
      (t): t is TitleInput & { selected: NonNullable<TitleInput["selected"]> } => !!t.selected,
    );
    if (selectedTitles.length < 2) return;
    setLoading(true);
    setError(null);
    try {
      const fetched = await Promise.all(
        selectedTitles.map(async (t) => {
          const data =
            t.selected.kind === "movie"
              ? await getCredits(t.selected.id)
              : await getTVAggregateCredits(t.selected.id);
          return { key: t.key, data };
        }),
      );
      setCreditsByKey((prev) => {
        const next = new Map(prev);
        for (const { key, data } of fetched) next.set(key, data);
        return next;
      });
    } catch {
      setError("Failed to load credits");
    } finally {
      setLoading(false);
    }
  };

  const selectedTitles = titles.filter(
    (t): t is TitleInput & { selected: NonNullable<TitleInput["selected"]> } => !!t.selected,
  );

  const intersectByName = <T extends { name: string }>(lists: T[][]): T[] => {
    if (lists.length < 2 || lists.some((list) => list.length === 0)) return [];
    const others = lists.slice(1).map((list) => new Set(list.map((item) => item.name)));
    return lists[0].filter((item) => others.every((set) => set.has(item.name)));
  };

  const commonCast = intersectByName(
    selectedTitles.map((t) => creditsByKey.get(t.key)?.cast ?? []),
  );
  const commonCrew = intersectByName(
    selectedTitles.map((t) => creditsByKey.get(t.key)?.crew ?? []),
  );

  const appearances = (key: string, name: string) => {
    const item = selectedTitles.find((t) => t.key === key);
    const credits = creditsByKey.get(key);
    const castMember = credits?.cast.find((c) => c.name === name);
    const crewMember = credits?.crew.find((c) => c.name === name);
    const role = castMember ? `as ${castMember.character}` : crewMember ? crewMember.job : "";
    return `${item?.selected?.title ?? ""} (${item?.selected?.year ?? "???"})${role ? ` — ${role}` : ""}`;
  };

  return (
    <Container maxWidth="lg">
      <Box sx={{ display: "flex", alignItems: "center", mb: 4 }}>
        <IconButton size="small" onClick={() => navigate("/")} aria-label="Back to home">
          <ArrowBack />
        </IconButton>
        <Box sx={{ flex: 1, textAlign: "center" }}>
          <Typography variant="h2" component="h2" gutterBottom>
            Compare Cast and Crew
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Find cast and crew that appear in two or more movies or TV shows.
          </Typography>
        </Box>
        <Box sx={{ width: 40 }} />
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Stack spacing={2}>
        {titles.map((item, index) => (
          <Paper
            key={item.key}
            sx={{ p: 2, display: "flex", flexDirection: "column", gap: 1 }}
            elevation={1}
          >
            <Box sx={{ display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
              <ToggleButtonGroup
                value={item.kind}
                exclusive
                onChange={(_, value) => setKind(index, value as TitleKind)}
                size="small"
              >
                <ToggleButton value="movie">Movie</ToggleButton>
                <ToggleButton value="tv">TV show</ToggleButton>
              </ToggleButtonGroup>
              <Button
                onClick={() => handleRemove(item.key)}
                disabled={titles.length <= 2}
                size="small"
              >
                Remove
              </Button>
            </Box>
            <form onSubmit={(e) => handleSearch(index, e)}>
              <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                <TextField
                  label="Search title"
                  value={item.query}
                  onChange={(e) => setQuery(index, e.target.value)}
                  fullWidth
                  margin="dense"
                  sx={{ sm: "auto" }}
                />
                <button type="submit">Search</button>
              </Box>
            </form>
            <FormControl fullWidth disabled={item.results.length === 0} sx={{ sm: "auto" }}>
              <FormLabel>{item.selected ? "Selected" : "Choose"}</FormLabel>
              <Select
                native
                value={item.selected?.title ?? ""}
                onChange={(e) => handleSelect(index, e)}
              >
                {item.results.map((r) => (
                  <option key={String(r.id)} value={String(r.id)}>
                    {r.title} ({r.year ?? "??"})
                  </option>
                ))}
              </Select>
            </FormControl>
          </Paper>
        ))}
        <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
          <Button variant="outlined" onClick={handleAdd} size="small">
            Add another title
          </Button>
        </Box>
      </Stack>

      <Button
        variant="contained"
        onClick={handleCompare}
        disabled={loading || selectedTitles.length < 2}
        sx={{ mt: 2 }}
        startIcon={loading ? <CircularProgress size={20} /> : undefined}
      >
        {loading ? "Comparing..." : "Compare all titles"}
      </Button>

      {(commonCast.length > 0 || commonCrew.length > 0) && (
        <Box sx={{ mt: 4 }}>
          {commonCast.length > 0 && (
            <>
              <Typography variant="h3" component="h3" gutterBottom>
                Common cast
              </Typography>
              <List dense>
                {commonCast.map((person) => (
                  <ListItem key={person.name + person.character} sx={{ py: 1 }}>
                    <ListItemText
                      primary={person.name}
                      secondary={selectedTitles
                        .map((t) => appearances(t.key, person.name))
                        .join("; ")}
                    />
                  </ListItem>
                ))}
              </List>
            </>
          )}
          {commonCrew.length > 0 && (
            <>
              <Typography variant="h3" component="h3" gutterBottom mt={2}>
                Common crew
              </Typography>
              <List dense>
                {commonCrew.map((person) => (
                  <ListItem key={person.name + person.job} sx={{ py: 1 }}>
                    <ListItemText
                      primary={person.name}
                      secondary={selectedTitles
                        .map((t) => appearances(t.key, person.name))
                        .join("; ")}
                    />
                  </ListItem>
                ))}
              </List>
            </>
          )}
        </Box>
      )}

      {selectedTitles.length >= 2 &&
        !(commonCast.length > 0 || commonCrew.length > 0) &&
        !loading && (
          <Typography color="text.secondary" sx={{ mt: 4 }}>
            No cast or crew appear in all selected titles.
          </Typography>
        )}
    </Container>
  );
}
