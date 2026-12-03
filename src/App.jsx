import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { RequirePermission, RequireSession } from './components/RouteGuards';
import AuthProvider from './context/AuthProvider';
import DataProvider from './context/DataProvider';
import { PERMISSIONS } from './data/users';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';

// Login y portada se cargan de inmediato (son lo primero que se ve). El resto de las pantallas se
// descarga al abrirlas, para que la primera carga sea más liviana (Layout muestra un indicador mientras tanto).
const Actas = lazy(() => import('./pages/Actas'));
const Auditoria = lazy(() => import('./pages/Auditoria'));
const Cobros = lazy(() => import('./pages/Cobros'));
const MisPagos = lazy(() => import('./pages/MisPagos'));
const Oficiales = lazy(() => import('./pages/Oficiales'));
const Planes = lazy(() => import('./pages/Planes'));
const Comprobante = lazy(() => import('./pages/Comprobante'));
const Pagos = lazy(() => import('./pages/Pagos'));
const Restablecer = lazy(() => import('./pages/Restablecer'));
const Calendario = lazy(() => import('./pages/Calendario'));
const EquipoDetalle = lazy(() => import('./pages/EquipoDetalle'));
const Equipos = lazy(() => import('./pages/Equipos'));
const Estadisticas = lazy(() => import('./pages/Estadisticas'));
const JugadorDetalle = lazy(() => import('./pages/JugadorDetalle'));
const Torneos = lazy(() => import('./pages/Torneos'));
const Usuarios = lazy(() => import('./pages/Usuarios'));

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <DataProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/restablecer" element={<Suspense fallback={null}><Restablecer /></Suspense>} />

            <Route
              element={
                <RequireSession>
                  <Layout />
                </RequireSession>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="torneos" element={<RequirePermission permission={PERMISSIONS.MANAGE_TOURNAMENTS} feature="gestionar torneos"><Torneos /></RequirePermission>} />
              <Route path="planes" element={<Planes />} />
              <Route path="cobros" element={<Cobros />} />
              <Route path="mis-pagos" element={<MisPagos />} />
              <Route path="oficiales" element={<RequirePermission permission={PERMISSIONS.PAY_OFFICIALS} feature="liquidar pagos a oficiales"><Oficiales /></RequirePermission>} />
              <Route path="equipos" element={<Equipos />} />
              <Route path="equipos/:teamId" element={<EquipoDetalle />} />
              <Route path="jugadores/:playerId" element={<JugadorDetalle />} />
              <Route path="calendario" element={<Calendario />} />
              <Route
                path="actas"
                element={
                  <RequirePermission permission={PERMISSIONS.RECORD_MATCHES} feature="registrar actas digitales">
                    <Actas />
                  </RequirePermission>
                }
              />
              <Route path="estadisticas" element={<Estadisticas />} />
              <Route
                path="usuarios"
                element={
                  <RequirePermission permission={PERMISSIONS.MANAGE_USERS} feature="administrar usuarios y roles">
                    <Usuarios />
                  </RequirePermission>
                }
              />
              <Route
                path="pagos"
                element={
                  <Pagos />
                }
              />
              {/* El resultado de Flow y el comprobante: el backend valida que el usuario pueda verlo. */}
              <Route path="pagos/resultado" element={<Comprobante />} />
              <Route path="pagos/:id" element={<Comprobante />} />
              <Route
                path="auditoria"
                element={
                  <RequirePermission permission={PERMISSIONS.MANAGE_USERS} feature="revisar la bitácora de auditoría">
                    <Auditoria />
                  </RequirePermission>
                }
              />
              <Route path="posiciones" element={<Navigate to="/estadisticas" replace />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </DataProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
