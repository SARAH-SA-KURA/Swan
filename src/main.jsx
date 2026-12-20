import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import MiniTimer from './components/mini/MiniTimer';
import './styles/index.css';

// The desktop app also opens a tiny always-on-top window for the timer (#mini)
const isMini = window.location.hash === '#mini';
if (isMini) document.documentElement.classList.add('mini-window');

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isMini ? <MiniTimer /> : <App />}
  </React.StrictMode>
);
