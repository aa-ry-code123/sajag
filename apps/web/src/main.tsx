import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';
import { markDevice } from './state/device';

markDevice();

createRoot(document.getElementById('root')!).render(<App />);
