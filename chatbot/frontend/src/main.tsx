import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import FirstVisitOpening from "./FirstVisitOpening";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
    <FirstVisitOpening />
  </StrictMode>,
);
