import { Box, Container, Link, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";

export default function Home() {
  return (
    <Container maxWidth="md">
      <Box sx={{ my: 8, textAlign: "center" }}>
        <Typography variant="h1" component="h1" gutterBottom>
          Movies
        </Typography>
        <Typography variant="h6" color="text.secondary" gutterBottom>
          Collection of tools for answering questions about movies and TV shows.
        </Typography>
        <Box sx={{ mt: 4 }}>
          <Typography variant="body2" color="text.secondary">
            Use the navigation to explore our tools:
          </Typography>
          <Box
            sx={{
              mt: 2,
              display: "flex",
              flexDirection: "column",
              gap: 1,
              alignItems: "flex-start",
            }}
          >
            <Link
              component={RouterLink}
              to="/age"
              sx={{ textDecoration: "none", "&:hover": { textDecoration: "underline" } }}
            >
              <Typography variant="subtitle2">• How old were they?</Typography>
            </Link>
            <Link
              component={RouterLink}
              to="/compare"
              sx={{ textDecoration: "none", "&:hover": { textDecoration: "underline" } }}
            >
              <Typography variant="subtitle2">• Compare Movie Cast and Crew</Typography>
            </Link>
          </Box>
        </Box>
      </Box>
    </Container>
  );
}
