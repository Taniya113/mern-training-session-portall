import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Navigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { sessionService, userService } from '../services';
import {
  createInstructorSchema,
  updateInstructorSchema,
  validateWithYup,
} from '../validations/schemas';

export default function Instructors() {
  const user = useSelector((state) => state.auth.user);
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingInstructor, setEditingInstructor] = useState(null);
  const [viewingInstructorId, setViewingInstructorId] = useState(null);
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    password: '',
    specialization: '',
    status: 'Active',
  });
  const [formError, setFormError] = useState('');
  const [actionError, setActionError] = useState('');

  const instructorsQuery = useQuery({
    queryKey: ['instructors'],
    queryFn: () => userService.getInstructors(),
    enabled: user?.role === 'Admin',
  });

  const sessionsQuery = useQuery({
    queryKey: ['sessions', { search: '', instructor: '', status: '' }],
    queryFn: () => sessionService.getAll(),
    enabled: user?.role === 'Admin',
  });

  const saveMutation = useMutation({
    mutationFn: ({ id, payload }) =>
      id
        ? userService.updateInstructor(id, payload)
        : userService.createInstructor(payload),
    onSuccess: () => {
      setModalOpen(false);
      setEditingInstructor(null);
      setFormState({
        name: '',
        email: '',
        password: '',
        specialization: '',
        status: 'Active',
      });
      queryClient.invalidateQueries({ queryKey: ['instructors'] });
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['public-overview'] });
    },
    onError: (err) => {
      setFormError(err.message || 'Could not save instructor');
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => userService.updateInstructorStatus(id, status),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['instructors'] });
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['public-overview'] });
    },
    onError: (err) => {
      setActionError(err.message || 'Failed to update instructor status');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => userService.deleteInstructor(id),
    onSuccess: () => {
      setActionError('');
      setViewingInstructorId(null);
      queryClient.invalidateQueries({ queryKey: ['instructors'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['public-overview'] });
    },
    onError: (err) => {
      setActionError(err.message || 'Failed to delete instructor');
    },
  });

  if (user?.role !== 'Admin') {
    return <Navigate to="/dashboard" replace />;
  }

  const allInstructors = instructorsQuery.data?.instructors || [];
  const allSessions = sessionsQuery.data?.sessions || [];
  const viewingInstructor =
    allInstructors.find((inst) => inst._id === viewingInstructorId) || null;

  const sessionCountByInstructor = allSessions.reduce((acc, session) => {
    const instId = session.instructor?._id;
    if (instId) {
      acc[instId] = (acc[instId] || 0) + 1;
    }
    return acc;
  }, {});

  const normalizedSearch = search.trim().toLowerCase();
  const filteredInstructors = normalizedSearch
    ? allInstructors.filter(
        (inst) =>
          inst.name?.toLowerCase().includes(normalizedSearch) ||
          inst.email?.toLowerCase().includes(normalizedSearch) ||
          inst.specialization?.toLowerCase().includes(normalizedSearch)
      )
    : allInstructors;

  function openAddModal() {
    setEditingInstructor(null);
    setFormState({
      name: '',
      email: '',
      password: '',
      specialization: '',
      status: 'Active',
    });
    setFormError('');
    setModalOpen(true);
  }

  function openEditModal(inst) {
    setEditingInstructor(inst);
    setFormState({
      name: inst.name || '',
      email: inst.email || '',
      password: '',
      specialization: inst.specialization || '',
      status: inst.status || 'Active',
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');

    if (editingInstructor) {
      const validation = await validateWithYup(updateInstructorSchema, {
        name: formState.name,
        email: formState.email,
        specialization: formState.specialization,
        status: formState.status,
      });
      if (!validation.valid) {
        setFormError(validation.message);
        return;
      }
      saveMutation.mutate({ id: editingInstructor._id, payload: validation.values });
      return;
    }

    const validation = await validateWithYup(createInstructorSchema, formState);
    if (!validation.valid) {
      setFormError(validation.message);
      return;
    }
    saveMutation.mutate({ id: null, payload: validation.values });
  }

  function handleToggleStatus(inst) {
    const nextStatus = inst.status === 'Inactive' ? 'Active' : 'Inactive';
    statusMutation.mutate({ id: inst._id, status: nextStatus });
  }

  function handleDelete(inst) {
    if (!window.confirm(`Delete instructor "${inst.name}"?`)) {
      return;
    }
    deleteMutation.mutate(inst._id);
  }

  const assignedSessionsForView = viewingInstructor
    ? allSessions.filter((s) => s.instructor?._id === viewingInstructor._id)
    : [];

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1>Instructors</h1>
          <p className="page-subtitle">
            View, create, edit, update status, and manage instructors.
          </p>
        </div>

        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          + Add Instructor
        </button>
      </div>

      <div className="filters-bar">
        <input
          type="search"
          className="filter-input"
          placeholder="Search instructors by name, email, or specialization..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {actionError && <div className="alert alert-error">{actionError}</div>}

      {instructorsQuery.isLoading ? (
        <div className="state-card">
          <div className="spinner" />
          <p>Loading instructors...</p>
        </div>
      ) : instructorsQuery.error ? (
        <div className="state-card state-error">
          <p>{instructorsQuery.error.message || 'Failed to load instructors'}</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => instructorsQuery.refetch()}
          >
            Retry
          </button>
        </div>
      ) : filteredInstructors.length === 0 ? (
        <div className="state-card">
          <h3>No instructors found</h3>
          <p>
            {search
              ? 'No instructors match your search query.'
              : 'Add your first instructor to assign training sessions.'}
          </p>
        </div>
      ) : (
        <div className="panel">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Specialization</th>
                  <th>Assigned Sessions</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInstructors.map((inst) => {
                  const status = inst.status || 'Active';
                  return (
                    <tr key={inst._id}>
                      <td className="cell-title">{inst.name}</td>
                      <td>{inst.email}</td>
                      <td>{inst.specialization || '-'}</td>
                      <td>
                        <span className="capacity-pill">
                          {sessionCountByInstructor[inst._id] || 0} Sessions
                        </span>
                      </td>
                      <td>
                        <span
                          className={`status-badge ${
                            status === 'Active' ? 'status-completed' : 'status-cancelled'
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setViewingInstructorId(inst._id)}
                          >
                            View
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => openEditModal(inst)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={statusMutation.isPending}
                            onClick={() => handleToggleStatus(inst)}
                          >
                            {status === 'Active' ? 'Set Inactive' : 'Set Active'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={deleteMutation.isPending}
                            onClick={() => handleDelete(inst)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {viewingInstructor && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h2>Instructor Details</h2>
              <button
                type="button"
                className="modal-close"
                onClick={() => setViewingInstructorId(null)}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            <dl className="detail-grid">
              <div>
                <dt>Name</dt>
                <dd>{viewingInstructor.name}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{viewingInstructor.email}</dd>
              </div>
              <div>
                <dt>Specialization</dt>
                <dd>{viewingInstructor.specialization || '-'}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{viewingInstructor.status || 'Active'}</dd>
              </div>
            </dl>

            <div className="enrolled-list">
              <h3>Assigned Sessions ({assignedSessionsForView.length})</h3>
              {assignedSessionsForView.length === 0 ? (
                <p className="empty-inline">No sessions assigned yet.</p>
              ) : (
                <ul>
                  {assignedSessionsForView.map((s) => (
                    <li key={s._id}>
                      <div>
                        <strong>{s.name}</strong>
                        <span>{s.status}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setViewingInstructorId(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h2>{editingInstructor ? 'Edit Instructor' : 'Add Instructor'}</h2>
              <button
                type="button"
                className="modal-close"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            {formError && <div className="alert alert-error">{formError}</div>}

            <form onSubmit={handleSubmit} className="form-stack" noValidate>
              <div className="form-group">
                <label htmlFor="instructor-name">Full Name</label>
                <input
                  id="instructor-name"
                  type="text"
                  placeholder="e.g. Rahul Sharma"
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="instructor-email">Email Address</label>
                <input
                  id="instructor-email"
                  type="email"
                  placeholder="instructor@portal.com"
                  value={formState.email}
                  onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                  required
                />
              </div>

              {!editingInstructor && (
                <div className="form-group">
                  <label htmlFor="instructor-password">Password</label>
                  <input
                    id="instructor-password"
                    type="password"
                    placeholder="Minimum 6 characters"
                    value={formState.password}
                    onChange={(e) =>
                      setFormState({ ...formState, password: e.target.value })
                    }
                    required
                  />
                </div>
              )}

              <div className="form-group">
                <label htmlFor="instructor-spec">
                  Specialization <span className="optional-label">(Optional)</span>
                </label>
                <input
                  id="instructor-spec"
                  type="text"
                  placeholder="e.g. MERN Stack & System Design"
                  value={formState.specialization}
                  onChange={(e) =>
                    setFormState({ ...formState, specialization: e.target.value })
                  }
                />
              </div>

              {editingInstructor && (
                <div className="form-group">
                  <label htmlFor="instructor-status">Status</label>
                  <select
                    id="instructor-status"
                    value={formState.status}
                    onChange={(e) =>
                      setFormState({ ...formState, status: e.target.value })
                    }
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              )}

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saveMutation.isPending}
                >
                  {saveMutation.isPending
                    ? 'Saving...'
                    : editingInstructor
                      ? 'Save Changes'
                      : 'Create Instructor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
