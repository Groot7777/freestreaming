import { createRoot } from "react-dom/client";
import HomePage from "./pages/_index";
import "./base.css";

const root = document.getElementById("root");
if (!root) throw new Error("Root element #root fehlt.");
createRoot(root).render(<HomePage />);
