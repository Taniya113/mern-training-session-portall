import { useSelector } from 'react-redux';
import { NavLink } from 'react-router-dom';

export default function Sidebar({ isOpen, onClose }) {
  const user = useSelector((state) => state.auth.user);
  const isAdmin = user?.role === 'Admin';

  const navItems = [
    {
      to: '/dashboard',
      label: 'Dashboard',
    },
    {
      to: '/sessions',
      label: 'Training Sessions',
    },
    ...(isAdmin
      ? [
          {
            to: '/instructors',
            label: 'Instructors',
          },
        ]
      : []),
    {
      to: '/trainees',
      label: 'Trainees',
    },
  ];

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Sidebar navigation">
        <div className="sidebar-header">
          <div className="navbar-brand">
            <span className="brand-dot" />
            <span className="brand-name">Training Portal</span>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            ×
          </button>
        </div>

        <nav className="sidebar-nav">
          <p className="sidebar-section-label">
            {isAdmin ? 'Admin Workspace' : 'Instructor Workspace'}
          </p>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? 'active' : ''}`
              }
            >
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
