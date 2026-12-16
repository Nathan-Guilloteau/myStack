// ============================================================
// frontend/src/main.tsx — Point d'entrée React
//
// React fonctionne avec des "composants" : des fonctions qui
// retournent du HTML (écrit en JSX, une syntaxe proche du HTML).
// Ici on monte le composant <App /> dans la div #root du index.html.
//
// "useState" = hook React pour gérer l'état (les données qui changent)
// "useEffect" = hook pour exécuter du code à un moment donné
// (ici : charger la liste au démarrage)
// ============================================================

import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

// createRoot(...).render(...) : monte l'app React dans le DOM
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
