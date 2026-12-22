import { createRoot } from 'react-dom/client';
import { CurrencyProvider } from './lib/currency';
import { I18nProvider } from './lib/i18n';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <I18nProvider>
    <CurrencyProvider>
      <App />
    </CurrencyProvider>
  </I18nProvider>,
);
