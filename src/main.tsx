import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import { Inicio } from './pages/Inicio';
import { PaginaMunicipio } from './pages/PaginaMunicipio';
import { NoEncontrado } from './pages/NoEncontrado';
import { Privacidad } from './pages/Privacidad';
import { ContenidoProvider } from './services/contenido';
import { SesionProvider } from './services/sesion';
import './styles/global.css';

const raiz = document.getElementById('root');
if (!raiz) {
  throw new Error('No se encuentra el elemento #root en index.html');
}

createRoot(raiz).render(
  <StrictMode>
    <SesionProvider>
      <ContenidoProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Inicio />} />
              <Route path="privacidad" element={<Privacidad />} />
              <Route path=":id" element={<PaginaMunicipio />} />
              <Route path="*" element={<NoEncontrado />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ContenidoProvider>
    </SesionProvider>
  </StrictMode>,
);
