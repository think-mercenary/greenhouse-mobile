import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App as ZApp, ZMPRouter } from 'zmp-ui';
import 'zmp-ui/zaui.css';
import './styles/app.css';
import { ApiError } from './api/client';
import { SessionProvider } from './api/session';
import { Toasts } from './components/toast';
import App from './App';

const qc = new QueryClient({ defaultOptions: { queries: { staleTime: 20_000, refetchOnWindowFocus: true, retry: (n, e) => n < 1 && !(e instanceof ApiError && e.status >= 400 && e.status < 500) } } });
createRoot(document.getElementById('app')!).render(
  <ZApp theme="light">
    <QueryClientProvider client={qc}>
      <ZMPRouter>
        <SessionProvider><App /></SessionProvider>
      </ZMPRouter>
      <Toasts />
    </QueryClientProvider>
  </ZApp>,
);
