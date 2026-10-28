import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./styles/index.css";

const app = (
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
const root = document.getElementById("root");
if (root.dataset.prerendered === "true" && window.location.pathname === "/")
  ReactDOM.hydrateRoot(root, app);
else ReactDOM.createRoot(root).render(app);
