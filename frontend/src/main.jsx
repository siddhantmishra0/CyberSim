import axios from 'axios';
// This will use the environment variable in production, 
// and fallback to empty string (which uses your vite proxy) locally
axios.defaults.baseURL = import.meta.env.VITE_API_BASE_URL || '';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
