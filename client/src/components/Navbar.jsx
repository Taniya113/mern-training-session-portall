import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authService } from '../services';
import { clearCredentials, setCredentials } from '../store/authSlice';
import { updateProfileSchema, validateWithYup } from '../validations/schemas';

export default function Navbar({ onToggleSidebar }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useSelector((state) => state.auth.user);

  const [menuOpen, setMenuOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    specialization: '',
  });
  const [formError, setFormError] = useState('');
  const menuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const logoutMutation = useMutation({
    mutationFn: () => authService.logout(),
    onSettled: () => {
      dispatch(clearCredentials());
      queryClient.clear();
      navigate('/login', { replace: true });
    },
  });

  const profileMutation = useMutation({
    mutationFn: (payload) => authService.updateProfile(payload),
    onSuccess: (res) => {
      if (res?.user) {
        dispatch(setCredentials(res.user));
      }
      setProfileModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['instructors'] });
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
    },
    onError: (err) => {
      setFormError(err.message || 'Failed to update profile');
    },
  });

  function openProfileModal() {
    setMenuOpen(false);
    setFormState({
      name: user?.name || '',
      email: user?.email || '',
      specialization: user?.specialization || '',
    });
    setFormError('');
    setProfileModalOpen(true);
  }

  async function handleProfileSubmit(e) {
    e.preventDefault();
    setFormError('');

    const validation = await validateWithYup(updateProfileSchema, formState);
    if (!validation.valid) {
      setFormError(validation.message);
      return;
    }

    const payload = {
      name: validation.values.name,
      email: validation.values.email,
      ...(user?.role === 'Instructor'
        ? { specialization: validation.values.specialization || '' }
        : {}),
    };

    profileMutation.mutate(payload);
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="btn btn-outline btn-sm sidebar-toggle-btn"
            onClick={onToggleSidebar}
            aria-label="Toggle navigation menu"
          >
            &#9776; Menu
          </button>
          <span className="topbar-title">Training Session Management</span>
        </div>

        <div className="profile-menu-wrap" ref={menuRef}>
          <button
            type="button"
            className="profile-avatar-btn"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label="Account menu"
            title={user?.name || 'Profile'}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </button>

          {menuOpen && (
            <div className="profile-dropdown" role="menu">
              {user && (
                <div className="profile-dropdown-header">
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                  <span className={`role-badge role-${user.role.toLowerCase()}`}>
                    {user.role}
                  </span>
                </div>
              )}

              <button
                type="button"
                className="profile-dropdown-item"
                role="menuitem"
                onClick={openProfileModal}
              >
                Update Profile
              </button>

              <button
                type="button"
                className="profile-dropdown-item danger"
                role="menuitem"
                disabled={logoutMutation.isPending}
                onClick={() => logoutMutation.mutate()}
              >
                {logoutMutation.isPending ? 'Logging out...' : 'Logout'}
              </button>
            </div>
          )}
        </div>
      </header>

      {profileModalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h2>Update Profile</h2>
              <button
                type="button"
                className="modal-close"
                onClick={() => setProfileModalOpen(false)}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            {formError && <div className="alert alert-error">{formError}</div>}

            <form onSubmit={handleProfileSubmit} className="form-stack" noValidate>
              <div className="form-group">
                <label htmlFor="profile-name">Full Name</label>
                <input
                  id="profile-name"
                  type="text"
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="profile-email">Email Address</label>
                <input
                  id="profile-email"
                  type="email"
                  value={formState.email}
                  onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                  required
                />
              </div>

              {user?.role === 'Instructor' && (
                <div className="form-group">
                  <label htmlFor="profile-spec">Specialization</label>
                  <input
                    id="profile-spec"
                    type="text"
                    value={formState.specialization}
                    onChange={(e) =>
                      setFormState({ ...formState, specialization: e.target.value })
                    }
                  />
                </div>
              )}

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setProfileModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={profileMutation.isPending}
                >
                  {profileMutation.isPending ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
