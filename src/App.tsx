import { Link, NavLink, Route, Routes } from 'react-router-dom';
import { useData } from './lib/store';
import CatalogPage from './pages/CatalogPage';
import ClientDetail from './pages/ClientDetail';
import Clients from './pages/Clients';
import Dashboard from './pages/Dashboard';
import Lookup from './pages/Lookup';
import NewOrder from './pages/NewOrder';
import OrderDetail from './pages/OrderDetail';
import Reports from './pages/Reports';
import Orders from './pages/Orders';
import SettingsPage from './pages/SettingsPage';

const NAV: Array<{ to: string; label: string; ico: string; end?: boolean }> = [
  { to: '/', label: 'Panel', ico: '📊', end: true },
  { to: '/nueva', label: 'Nueva', ico: '➕' },
  { to: '/atenciones', label: 'Atenciones', ico: '🛠️' },
  { to: '/clientes', label: 'Clientes', ico: '👤' },
  { to: '/consulta', label: 'Consulta', ico: '🔎' },
  { to: '/catalogo', label: 'Catálogo', ico: '🏷️' },
  { to: '/ajustes', label: 'Ajustes', ico: '⚙️' },
];

export default function App() {
  const { storageError, db } = useData();
  return (
    <div className="app">
      <aside className="sidebar">
        <Link to="/" className="brand" style={{ color: '#fff', textDecoration: 'none' }}>
          <img src="/icon.svg" alt="" />
          {db.settings.businessName || 'Medicompu'}
        </Link>
        <nav className="nav">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}>
              <span className="ico" aria-hidden>{n.ico}</span>
              {n.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="content">
        {storageError && <div className="banner no-print">{storageError}</div>}
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/nueva" element={<NewOrder />} />
          <Route path="/atenciones" element={<Orders />} />
          <Route path="/atenciones/:id" element={<OrderDetail />} />
          <Route path="/clientes" element={<Clients />} />
          <Route path="/clientes/:id" element={<ClientDetail />} />
          <Route path="/consulta" element={<Lookup />} />
          <Route path="/informes" element={<Reports />} />
          <Route path="/catalogo" element={<CatalogPage />} />
          <Route path="/ajustes" element={<SettingsPage />} />
          <Route
            path="*"
            element={
              <div className="card empty">
                Página no encontrada. <Link to="/">Volver al panel</Link>
              </div>
            }
          />
        </Routes>
      </main>
    </div>
  );
}
