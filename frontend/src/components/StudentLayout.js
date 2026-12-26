import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import bitLogoImg from '../assets/bit-logo.png';
import UserProfileModal from './UserProfileModal';

const STUDENT_NAV_ITEMS = [
  {
    to: '/student/dashboard',
    label: 'Dashboard',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    to: '/student/profile',
    label: 'My Profile',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
  {
    to: '/student/academic-progress',
    label: 'Academic Progress',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    ),
  },
  {
    to: '/student/achievements',
    label: 'Achievements',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="8" r="6" />
        <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
      </svg>
    ),
  },
  {
    to: '/student/career-goals',
    label: 'Career Goals',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="12" r="6" />
        <circle cx="12" cy="12" r="2" />
      </svg>
    ),
  },
  {
    to: '/student/development-plan',
    label: 'Development Plan',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M9 11l3 3L22 4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </svg>
    ),
  },
  {
    to: '/student/mentor',
    label: 'My Mentor',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
];

/**
 * Distinct Navy-Blue / White / Light-Grey Read-Only Student Portal Shell.
 * Features a full 8-item labeled sidebar on desktop/laptop and a slide-out drawer on mobile/tablet.
 */
const StudentLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  if (!user) return null;

  const initials = (user.name || 'S')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = () => {
    setDrawerOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <div className="student-portal-shell">
      {/* Mobile / Tablet backdrop when drawer is open */}
      {drawerOpen && (
        <div
          className="student-drawer-backdrop d-lg-none"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Distinct Navy-Blue Student Sidebar (8 items: 7 pages + Logout) */}
      <aside
        className={`student-sidebar ${drawerOpen ? 'open' : ''}`}
        aria-label="Student Portal Navigation"
      >
        <div className="student-sidebar-brand">
          <Link
            to="/student/dashboard"
            className="d-flex align-items-center gap-2 text-decoration-none text-white"
            onClick={() => setDrawerOpen(false)}
          >
            <img
              src={bitLogoImg}
              alt="BIT Logo"
              className="bg-white rounded p-1"
              style={{ width: 38, height: 38, objectFit: 'contain' }}
            />
            <div className="lh-sm">
              <div className="fw-bold" style={{ fontSize: '0.88rem', letterSpacing: '0.02em' }}>
                STUDENT PORTAL
              </div>
              <div className="opacity-75" style={{ fontSize: '0.68rem' }}>
                Academic view
              </div>
            </div>
          </Link>
        </div>

        <nav className="student-sidebar-nav">
          {STUDENT_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) => `student-nav-link ${isActive ? 'active' : ''}`}
            >
              <span className="student-nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="student-sidebar-footer">
          <button type="button" className="student-nav-link student-logout-link w-100" onClick={handleLogout}>
            <span className="student-nav-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Top White Bar */}
      <header className="student-topbar gap-2">
        <div className="d-flex align-items-center gap-2 min-w-0 flex-grow-1">
          <button
            type="button"
            className="btn btn-light border btn-sm d-lg-none flex-shrink-0"
            onClick={() => setDrawerOpen((prev) => !prev)}
            aria-label="Toggle student menu"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <div className="lh-sm min-w-0">
            <div className="fw-bold text-dark text-truncate" style={{ fontSize: '0.92rem' }}>
              Mentor–Mentee Student Portal
            </div>
            <div className="text-muted d-none d-sm-block text-truncate" style={{ fontSize: '0.7rem' }}>
              Bannari Amman Institute of Technology
            </div>
          </div>
        </div>

        <button
          type="button"
          className="navbar-user-chip flex-shrink-0"
          onClick={() => setShowProfileModal(true)}
          title="View Student Info"
        >
          <div
            className="navbar-avatar-circle"
            style={{ background: 'linear-gradient(135deg, #0f294d, #1e4d8c)' }}
          >
            {initials}
          </div>
          <div className="text-start d-none d-sm-block lh-sm">
            <div className="text-muted" style={{ fontSize: '0.7rem', fontWeight: 600 }}>
              {user.register_no || 'STUDENT'} &bull; {user.dept}
            </div>
            <div className="fw-bold text-dark text-uppercase" style={{ fontSize: '0.78rem' }}>
              {user.name}
            </div>
          </div>
        </button>
      </header>

      {/* Main Content Area */}
      <main className="student-main-content">
        <div className="app-main-container">{children}</div>
      </main>

      <UserProfileModal show={showProfileModal} user={user} onClose={() => setShowProfileModal(false)} />
    </div>
  );
};

export default StudentLayout;

