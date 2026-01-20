import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { testSupabaseConnection } from './lib/supabaseTest';
import { sendDebugPing } from './lib/debugPing';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

// Executar teste de conexão com Supabase (Auth Session)
testSupabaseConnection();

// Executar teste de escrita e leitura (Table debug_pings)
sendDebugPing();

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);