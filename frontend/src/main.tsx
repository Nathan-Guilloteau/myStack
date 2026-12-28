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
import WeekendPage from "./weekend/WeekendPage";
import "./index.css";

// La route /weekend est choisie AVANT le montage de App : ainsi, aucun appel
// de session ou d'API n'est déclenché et la page collaborative reste sans login.
const isWeekendRoute = /^\/weekend\/?$/.test(window.location.pathname);

// Titre de l'onglet propre à chaque route.
document.title = isWeekendRoute ? "WeekendPotos" : "myStack — Gestion des items";

// createRoot(...).render(...) : monte l'app React dans le DOM
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {isWeekendRoute ? <WeekendPage /> : <App />}
  </React.StrictMode>
);
