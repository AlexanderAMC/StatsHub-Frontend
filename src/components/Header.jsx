import { Link, useLocation } from 'react-router-dom';
import { LogIn, Menu } from 'lucide-react';
import NotificationsMenu from './NotificationsMenu';
import { useAuth } from '../hooks/useAuth';

export default function Header({ liveCount, onOpenMenu, onOpenProfile }) {
  const { user, isGuest } = useAuth();
  const location = useLocation();

  return (
    <header className="no-print sh-header position-sticky top-0 px-3 px-md-4 py-3 shadow-sm d-flex align-items-center justify-content-between gap-3" style={{ zIndex: 1020 }}>
      <div className="d-flex align-items-center gap-3">
        <button type="button" onClick={onOpenMenu} className="btn btn-light d-lg-none p-2" aria-label="Abrir menú">
          <Menu size={20} />
        </button>
        {/* El título de la marca lleva a Inicio, como en cualquier sitio. */}
        <Link to="/" className="text-decoration-none sh-header-brand" aria-label="StatsHub Deportivo: ir al inicio">
          <h1 className="h5 mb-0 fw-bold text-uppercase" style={{ color: '#1E0A3C', letterSpacing: '0.5px' }}>
            StatsHub <span className="sh-gradient-text">Deportivo</span>
          </h1>
          <small className="text-muted d-none d-sm-block">Plataforma Web de Gestión y Analítica Deportiva</small>
        </Link>
      </div>

      <div className="d-flex align-items-center gap-2 gap-md-3">
        {liveCount > 0 && (
          <Link to="/calendario" className="badge bg-danger text-decoration-none rounded-pill px-3 py-2 d-none d-sm-inline">
            ● {liveCount} en vivo
          </Link>
        )}

        <NotificationsMenu />

        {isGuest ? (
          <>
            <span className="badge bg-secondary-subtle text-secondary-emphasis d-none d-md-inline">Modo invitado</span>
            <Link
              to="/login"
              state={{ from: location }}
              className="btn btn-sm btn-brand fw-bold d-flex align-items-center gap-2 rounded-pill px-3 py-1"
            >
              <LogIn size={16} />
              <span>Iniciar sesión</span>
            </Link>
          </>
        ) : (
          <button
            type="button"
            onClick={onOpenProfile}
            className="btn btn-outline-dark btn-sm d-flex align-items-center gap-2 rounded-pill p-1 pe-sm-3 fw-medium"
            aria-label={`Mi perfil: ${user.name}`}
          >
            <span className="sh-avatar" style={{ width: '30px', height: '30px', fontSize: '0.8rem' }}>{user.initials}</span>
            <span className="d-none d-sm-inline text-truncate" style={{ maxWidth: '140px' }}>{user.name}</span>
          </button>
        )}
      </div>
    </header>
  );
}
