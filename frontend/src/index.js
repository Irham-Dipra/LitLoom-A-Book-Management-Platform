import React from 'react';
import ReactDOM from 'react-dom/client';
import './theme.css';
import './index.css';
import App from './App';
import { ensureDemoSession } from './auth/session';

const root = ReactDOM.createRoot(document.getElementById('root'));
// Sign visitors in as the demo reader first, so every page renders signed in.
ensureDemoSession().finally(() => root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
));

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
