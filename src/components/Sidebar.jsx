import { Link, NavLink, useLocation } from 'react-router-dom';
import { Offcanvas } from 'react-bootstrap';
import { LogIn, LogOut } from 'lucide-react';
import logoStatsHub from '../assets/logo.jpg';
import { NAV_ITEMS } from '../data/navItems';
import { ROLE_LABELS } from '../data/users';
import { useAuth } from '../hooks/useAuth';

const PLAN_LABELS = { BASICO: 'Básico', PRO: 'Pro', ULTRA: 'Ultra' };

function SidebarContent({ onNavigate, onOpenProfile }) {
  const { user, isGuest, can, logout } = useAuth();
  const location = useLocation();

  return (
    <div className="d-flex flex-column h-100">
      {/* Marca: fija arriba */}
      <Link to="/" onClick={onNavigate} className="sh-sidebar-brand d-flex align-items-center gap-3 px-1 py-2 flex-shrink-0">
        <span className="sh-logo-tile">
          <img src={logoStatsHub} alt="" />
        </span>
        <span className="lh-1">
          <span className="d-block font-display fs-4 text-white">StatsHub</span>
          <span className="d-block font-display sh-gradient-text" style={{ fontSize: '0.95rem', letterSpacing: '0.12em' }}>Deportivo</span>
        </span>
      </Link>

      {/* Menú: es lo único que se desplaza, así el usuario y "Cerrar sesión" siempre se ven */}
      <nav aria-label="Navegación principal" className="sh-nav-scroll flex-grow-1 my-3">
        <ul className="nav flex-column gap-1">
          {NAV_ITEMS.map(({ path, label, icon: Icon, permission, anyOf, roles, members }) => {
            const locked = !((!permission || can(permission))
              && (!anyOf || anyOf.some((p) => can(p)))
              && (!roles || roles.includes(user?.role))
              && (!members || (user && !isGuest)));
            // Cada perfil ve solo lo suyo: sin candados en el menú.
            if (locked) return null;
            return (
              <li className="nav-item" key={path}>
                <NavLink
                  to={path}
                  end={path === '/'}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `nav-link d-flex align-items-center gap-3 px-3 py-2 rounded-3 fw-medium transition-all ${
                      isActive ? 'sh-nav-active' : 'text-white-50 hover-white'
                    }`
                  }
                >
                  <Icon size={20} className="flex-shrink-0" /> {label}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {isGuest ? (
        <div className="sh-sidebar-footer flex-shrink-0 pt-3">
          <div className="p-3 rounded-3 sh-profile-btn">
          <p className="small text-white-50 mb-2">
            Estás como invitado. Inicia sesión para registrar actas y gestionar torneos.
          </p>
          <Link
            to="/login"
            state={{ from: location }}
            onClick={onNavigate}
            className="btn btn-warning btn-sm w-100 fw-bold d-flex align-items-center justify-content-center gap-2"
          >
            <LogIn size={16} /> Iniciar sesión
          </Link>
          </div>
        </div>
      ) : (
        <div className="sh-sidebar-footer flex-shrink-0 pt-3 d-flex flex-column gap-2">
          <button
            type="button"
            onClick={() => {
              onNavigate?.();
              onOpenProfile();
            }}
            className="btn p-2 w-100 text-start rounded-3 sh-profile-btn"
          >
            <span className="d-flex align-items-center gap-2">
              <span className="sh-avatar" style={{ width: '38px', height: '38px' }}>
                {user.initials}
              </span>
              <span className="overflow-hidden">
                <span className="d-block text-white text-truncate small fw-bold">{user.name}</span>
                <span className="d-block text-warning" style={{ fontSize: '0.75rem' }}>
                  {ROLE_LABELS[user.role]}
                  {/* El plan suma funciones sin cambiar el rol: se muestra junto a él para que se note. */}
                  {user.plan && PLAN_LABELS[user.plan] && <span className="text-white-50"> · Plan {PLAN_LABELS[user.plan]}</span>}
                </span>
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate?.();
              logout();
            }}
            className="btn btn-sm sh-logout-btn w-100 d-flex align-items-center justify-content-center gap-2 fw-semibold"
          >
            <LogOut size={16} /> Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );
}

export default function Sidebar({ showMenu, onCloseMenu, onOpenProfile }) {
  return (
    <>
      {/* Escritorio: barra fija */}
      <aside
        className="no-print d-none d-lg-block p-3 text-white shadow-lg sticky-top sh-sidebar"
        style={{ width: '280px', minWidth: '280px', height: '100vh', top: 0 }}
      >
        <SidebarContent onOpenProfile={onOpenProfile} />
      </aside>

      {/* Móvil y tablet: menú deslizable */}
      <Offcanvas
        show={showMenu}
        onHide={onCloseMenu}
        className="no-print text-white d-lg-none sh-sidebar"
        style={{ width: '280px' }}
      >
        <Offcanvas.Header closeButton closeVariant="white" className="pb-0">
          <Offcanvas.Title as="span" className="visually-hidden">
            Menú
          </Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body className="pt-0 d-flex flex-column overflow-hidden">
          <SidebarContent onNavigate={onCloseMenu} onOpenProfile={onOpenProfile} />
        </Offcanvas.Body>
      </Offcanvas>
    </>
  );
}
