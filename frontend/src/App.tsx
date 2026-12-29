import { CssBaseline, ThemeProvider } from "@mui/material";
import { Route, Routes } from "react-router-dom";
import Age from "./pages/Age";
import Compare from "./pages/Compare";
import Home from "./pages/Home";
import theme from "./theme";

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/age" element={<Age />} />
        <Route path="/compare" element={<Compare />} />
      </Routes>
    </ThemeProvider>
  );
}

export default App;
