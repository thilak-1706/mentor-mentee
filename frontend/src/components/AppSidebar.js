import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BitLogo from './BitLogo';

/**
 * Responsive navigation:
 * - Tablet/Laptop/Monitor (>= md): Fixed immovable left icon rail with expanding purple hover pills
 * - Mobile (< md): Fixed sleek bottom navigation bar for comfortable thumb access
 */
const AppSidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const homePath = user.role === 'admin' ? '/admin/dashboard' : '/mentor/dashboard';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems =
    user.role === 'admin'
      ? [
          {
            to: '/admin/dashboard',
            label: 'Dashboard',
            fullLabel: 'Admin Dashboard',
            icon: (
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" />
              </svg>
            ),
          },
          {
            to: '/admin/mappings',
            label: 'Mappings',
            fullLabel: 'Admin Mappings',
            icon: (
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M16 3h5v5" />
                <path d="M8 3H3v5" />
                <path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3" />
                <path d="m15 9 6-6" />
              </svg>
            ),
          },
          {
            to: '/mentor/mentees',
            label: 'Dossiers',
            fullLabel: 'All Student Dossiers',
            icon: (
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            ),
          },
        ]
      : [
          {
            to: '/mentor/dashboard',
            label: 'Dashboard',
            fullLabel: 'Dashboard',
            icon: (
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" />
              </svg>
            ),
          },
          {
            to: '/mentor/mentees',
            label: 'Mentees',
            fullLabel: 'Mentee List',
            icon: (
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            ),
          },
          {
            to: '/mentor/profile',
            label: 'Profile',
            fullLabel: 'Mentor Profile',
            icon: (
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            ),
          },
        ];

  return (
    <>
      {/* Desktop / Tablet Fixed Left Rail */}
      <aside className="fixed-app-sidebar d-none d-md-flex" aria-label="Primary Navigation">
        <Link
          to={homePath}
          className="sidebar-logo-slot text-decoration-none"
          title="Mentor–Mentee Portal Home"
        >
          <BitLogo iconOnly compact />
        </Link>

        <nav className="sidebar-rail-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              aria-label={item.fullLabel}
              className={({ isActive }) => `sidebar-rail-btn ${isActive ? 'active' : ''}`}
            >
              <span className="sidebar-rail-pill">
                <span className="sidebar-rail-icon">{item.icon}</span>
                <span className="sidebar-rail-label">{item.fullLabel}</span>
              </span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-rail-footer">
          <button
            type="button"
            aria-label="Logout"
            className="sidebar-rail-btn sidebar-logout-btn"
            onClick={handleLogout}
          >
            <span className="sidebar-rail-pill">
              <span className="sidebar-rail-icon">
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              </span>
              <span className="sidebar-rail-label">Logout</span>
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav className="mobile-bottom-nav d-flex d-md-none" aria-label="Mobile Navigation">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `mobile-bottom-item ${isActive ? 'active' : ''}`}
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
        <button type="button" className="mobile-bottom-item text-danger" onClick={handleLogout}>
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          <span>Logout</span>
        </button>
      </nav>
    </>
  );
};

export default AppSidebar;
