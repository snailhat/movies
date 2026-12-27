import { Box, Container, Typography } from "@mui/material";

export default function Age() {
  return (
    <Container maxWidth="md">
      <Box sx={{ my: 8 }}>
        <Typography variant="h2" component="h2" gutterBottom>
          How old were they?
        </Typography>
        <Typography variant="body1" color="text.secondary">
          This tool is coming soon — it will calculate actor/actress ages at the time of a movie's
          release.
        </Typography>
      </Box>
    </Container>
  );
}
