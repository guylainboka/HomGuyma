import {createRoot} from 'react-dom/client';
import App from './App.tsx';
// Fonts are bundled (no request to Google Fonts): the app starts fully offline.
import './fonts.css';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);
