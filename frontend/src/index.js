import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Création du root
const root = ReactDOM.createRoot(document.getElementById('root'));

// Rendu de l'application
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);