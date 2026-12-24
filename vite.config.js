import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Porta fixa: as notas salvas ficam ligadas ao endereço (localhost:5173)
export default defineConfig({ plugins: [react()], server: { port: 5173, strictPort: true, open: true } });
