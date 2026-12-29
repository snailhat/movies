import { Box, Card, CardContent, Container, Link, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";

const tools = [
  {
    to: "/age",
    name: "Age Calculator",
    description:
      "Calculate how old the cast and crew were when a movie or TV show was released or first aired.",
  },
  {
    to: "/compare",
    name: "Compare Cast and Crew",
    description: "Find cast and crew members that appear in two or more movies or TV shows.",
  },
];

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
              gap: 2,
              alignItems: "center",
            }}
          >
            {tools.map((tool) => (
              <Link
                key={tool.to}
                component={RouterLink}
                to={tool.to}
                sx={{ textDecoration: "none", width: { xs: "100%", sm: 320 } }}
              >
                <Card elevation={1}>
                  <CardContent>
                    <Typography variant="subtitle2" component="h3" gutterBottom>
                      {tool.name}
                    </Typography>
                    <Typography variant="body1" color="text.secondary">
                      {tool.description}
                    </Typography>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </Box>
        </Box>
      </Box>
    </Container>
  );
}
