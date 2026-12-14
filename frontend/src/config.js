/** Frontend configuration from Vite env variables (see .env.example). */
export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');
