import "./styles.css";
import { ApexDriftApp } from "./game";

const root = document.getElementById("app");
if (!root) {
  throw new Error("Root #app element not found");
}

new ApexDriftApp(root);
