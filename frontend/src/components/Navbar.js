import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BitLogo from './BitLogo';
import UserProfileModal from './UserProfileModal';

const Navbar = () => {
  const { user } = useAuth();
  const [showProfileModal, setShowProfileModal] = useState(false);

  if (!user) return null;

  const homePath = user.role === 'admin' ? '/admin/mappings' : '/mentor/dashboard';

  const initials = (user.name || 'U')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const userCode = user.register_no || `${user.role.toUpperCase()} • ${user.dept}`;

  return (
    <>
      <header className="fixed-erp-navbar gap-2">
        <div className="d-flex align-items-center min-w-0 flex-grow-1">
          {/* Desktop / Tablet: title aligns beside sidebar logo; Mobile: compact logo + title */}
          <Link to={homePath} className="text-decoration-none d-none d-md-inline-flex min-w-0">
            <BitLogo textOnly />
          </Link>
          <Link to={homePath} className="text-decoration-none d-inline-flex d-md-none min-w-0 w-100">
            <BitLogo compact />
          </Link>
        </div>

        <div className="d-flex align-items-center flex-shrink-0">
          <button
            type="button"
            className="navbar-user-chip"
            onClick={() => setShowProfileModal(true)}
            title="View User Profile"
          >
            <div className="navbar-avatar-circle">{initials}</div>
            <div className="text-start d-none d-sm-block lh-sm">
              <div className="text-muted" style={{ fontSize: '0.7rem', fontWeight: 600 }}>
                {userCode}
              </div>
              <div className="fw-bold text-dark text-uppercase" style={{ fontSize: '0.78rem' }}>
                {user.name}
              </div>
            </div>
          </button>
        </div>
      </header>

      <UserProfileModal
        show={showProfileModal}
        user={user}
        onClose={() => setShowProfileModal(false)}
      />
    </>
  );
};

export default Navbar;
