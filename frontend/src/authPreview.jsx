import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import AuthPreviewPage from "./features/auth/pages/AuthPreviewPage.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AuthPreviewPage />
  </StrictMode>,
);
