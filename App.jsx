import { useState } from 'react';
import {
  Navigate, Route, Routes, NavLink,
  Link, useLocation
} from 'react-router-dom';

import {
  Activity, Bell, CalendarDays, ChevronRight,
  HeartPulse, Hospital, LayoutDashboard, LogOut,
  Menu, Search, ShieldCheck, Stethoscope,
  Users, X
} from 'lucide-react';

import { useAuth } from './auth.jsx';
import Login from './pages/Login.jsx';
import Patient from './pages/Patient.jsx';
import Staff from './pages/Staff.jsx';
import Admin from './pages/Admin.jsx';

const home = {
  patient: '/patient',
  staff: '/staff',
  admin: '/admin'
};

const items = {
  patient: [
    ['/patient', 'Find & book', Search],
    ['/patient?tab=mine', 'My appointments', CalendarDays],
    ['/patient?tab=notif', 'Notifications', Bell]
  ],

  staff: [
    ['/staff', 'Queue dashboard', Activity]
  ],

  admin: [
    ['/admin', 'Overview & reports', LayoutDashboard],
    ['/admin?tab=hospitals', 'Hospitals', Hospital],
    ['/admin?tab=services', 'Services', Stethoscope],
    ['/admin?tab=users', 'Users & staff', Users],
    ['/staff', 'Queue dashboard', Activity]
  ]
};

function Guard({ roles, children }) {
  const { user, ready } = useAuth();

  if (!ready) {
    return (
      <div className="sq-loading">
        Loading SmartQueue…
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return roles.includes(user.role)
    ? children
    : <Navigate to={home[user.role] || '/login'} replace />;
}

function Shell({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [menu, setMenu] = useState(false);

  const current = location.pathname + location.search;
  const nav = items[user.role] || [];

  const page =
    nav.find(([path]) => path === current)?.[1] ||
    'Dashboard';

  return (
    <div className="sq-layout">

      {menu && (
        <button
          className="sq-overlay"
          onClick={() => setMenu(false)}
          aria-label="Close navigation"
        />
      )}

      <aside className={
        'sq-sidebar ' + (menu ? 'sq-open' : '')
      }>

        <div className="sq-sidebar-header">

          <Link
            className="sq-logo"
            to={home[user.role]}
          >
            <span className="sq-logo-icon">
              <HeartPulse size={23}/>
            </span>

            <span>
              smart<b>queue</b>
              <small>HEALTHCARE PLATFORM</small>
            </span>
          </Link>

          <button
            onClick={() => setMenu(false)}
            className="sq-close"
            aria-label="Close"
          >
            <X size={20}/>
          </button>
        </div>

        <p className="sq-nav-title">
          WORKSPACE
        </p>

        <nav className="sq-navigation">
          {nav.map(([path, label, Icon]) => (
            <NavLink
              onClick={() => setMenu(false)}
              to={path}
              key={path}
              className={
                'sq-navigation-link ' +
                (current === path ? 'sq-selected' : '')
              }
            >
              <Icon size={18}/>
              <span>{label}</span>

              {current === path && (
                <ChevronRight
                  size={15}
                  className="ml-auto"
                />
              )}
            </NavLink>
          ))}
        </nav>

        <div className="sq-sidebar-foot">

          <div className="sq-secure">
            <ShieldCheck size={19}/>

            <div>
              <strong>Secure workspace</strong>
              <small>Real database connection</small>
            </div>
          </div>

          <button
            onClick={logout}
            className="sq-navigation-link sq-logout"
          >
            <LogOut size={18}/>
            Sign out
          </button>

        </div>
      </aside>

      <div className="sq-main">

        <header className="sq-topbar">

          <div className="flex items-center gap-3">

            <button
              onClick={() => setMenu(true)}
              className="sq-menu"
              aria-label="Open menu"
            >
              <Menu size={22}/>
            </button>

            <span className="sq-breadcrumb">
              Workspace
              <ChevronRight size={13}/>
              <b>{page}</b>
            </span>

          </div>

          <div className="sq-profile">

            <span className="sq-date">
              {new Date().toLocaleDateString(
                'en-IN',
                {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric'
                }
              )}
            </span>

            <span className="sq-avatar">
              {user.name?.charAt(0).toUpperCase()}
            </span>

            <div className="sq-profile-name">
              <strong>{user.name}</strong>
              <small>{user.role}</small>
            </div>

          </div>

        </header>

        <main className="sq-page">

          <div className="sq-page-intro">

            <span className="sq-eyebrow">
              {user.role.toUpperCase()} PORTAL
            </span>

            <h1>{page}</h1>

            <p>
              {user.role === 'patient'
                ? 'Find care, manage tokens and track your queue in real time.'
                : user.role === 'staff'
                ? 'Manage waiting patients and keep appointments moving.'
                : 'Hospital operations and insights, all in one place.'}
            </p>

          </div>

          {children}

        </main>

        <footer className="sq-footer">
          © {new Date().getFullYear()} SmartQueue
          <span>Making every minute count.</span>
        </footer>

      </div>

    </div>
  );
}

export default function App() {
  const { user } = useAuth();
  const location = useLocation();

  return (
    <Routes>

      <Route
        path="/login"
        element={
          user
            ? <Navigate to={home[user.role]} replace/>
            : <Login/>
        }
      />

      <Route
        path="/patient"
        element={
          <Guard roles={['patient']}>
            <Shell>
              <Patient key={location.search}/>
            </Shell>
          </Guard>
        }
      />

      <Route
        path="/staff"
        element={
          <Guard roles={['staff', 'admin']}>
            <Shell>
              <Staff/>
            </Shell>
          </Guard>
        }
      />

      <Route
        path="/admin"
        element={
          <Guard roles={['admin']}>
            <Shell>
              <Admin key={location.search}/>
            </Shell>
          </Guard>
        }
      />

      <Route
        path="*"
        element={
          <Navigate
            to={user ? home[user.role] : '/login'}
            replace
          />
        }
      />

    </Routes>
  );
}