import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { sessionService, traineeService } from '../services';
import { traineeSchema, validateWithYup } from '../validations/schemas';

export default function Trainees() {
  const user = useSelector((state) => state.auth.user);
  const isAdmin = user?.role === 'Admin';
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [sessionFilter, setSessionFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTrainee, setEditingTrainee] = useState(null);
  const [viewingTraineeId, setViewingTraineeId] = useState(null);
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    phone: '',
    sessionId: '',
    status: 'Active',
  });
  const [formError, setFormError] = useState('');
  const [actionError, setActionError] = useState('');

  const traineesQuery = useQuery({
    queryKey: ['trainees', search],
    queryFn: () => traineeService.getAll(search),
  });

  const sessionsQuery = useQuery({
    queryKey: ['sessions', { search: '', instructor: '', status: '' }],
    queryFn: () => sessionService.getAll(),
  });

  const saveTraineeMutation = useMutation({
    mutationFn: ({ id, payload }) =>
      id ? traineeService.update(id, payload) : traineeService.create(payload),
    onSuccess: () => {
      setModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['trainees'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['public-overview'] });
    },
    onError: (err) => {
      setFormError(err.message || 'Could not save trainee');
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => traineeService.updateStatus(id, status),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['trainees'] });
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['public-overview'] });
    },
    onError: (err) => {
      setActionError(err.message || 'Failed to update trainee status');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => traineeService.remove(id),
    onSuccess: () => {
      setActionError('');
      setViewingTraineeId(null);
      queryClient.invalidateQueries({ queryKey: ['trainees'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['public-overview'] });
    },
    onError: (err) => {
      setActionError(err.message || 'Failed to delete trainee');
    },
  });

  const allTrainees = traineesQuery.data?.trainees || [];
  const allSessions = sessionsQuery.data?.sessions || [];

  const sessionsByTrainee = allSessions.reduce((acc, session) => {
    for (const t of session.trainees || []) {
      const tid = t._id;
      if (!acc[tid]) acc[tid] = [];
      acc[tid].push(session);
    }
    return acc;
  }, {});

  const trainees = sessionFilter
    ? allTrainees.filter((t) =>
        (sessionsByTrainee[t._id] || []).some((s) => s._id === sessionFilter)
      )
    : allTrainees;

  const viewingTrainee =
    allTrainees.find((t) => t._id === viewingTraineeId) || null;

  function openAddModal() {
    setEditingTrainee(null);
    setFormState({
      name: '',
      email: '',
      phone: '',
      sessionId: '',
      status: 'Active',
    });
    setFormError('');
    setModalOpen(true);
  }

  function openEditModal(trainee) {
    const currentSessions = sessionsByTrainee[trainee._id] || [];
    setEditingTrainee(trainee);
    setFormState({
      name: trainee.name || '',
      email: trainee.email || '',
      phone: trainee.phone || '',
      sessionId: currentSessions[0]?._id || '',
      status: trainee.status || 'Active',
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');

    const validation = await validateWithYup(traineeSchema, formState);
    if (!validation.valid) {
      setFormError(validation.message);
      return;
    }

    saveTraineeMutation.mutate({
      id: editingTrainee?._id,
      payload: {
        ...validation.values,
        sessionId: formState.sessionId || '',
        status: formState.status,
      },
    });
  }

  function handleToggleStatus(trainee) {
    const nextStatus = trainee.status === 'Inactive' ? 'Active' : 'Inactive';
    statusMutation.mutate({ id: trainee._id, status: nextStatus });
  }

  function handleDelete(trainee) {
    if (!window.confirm(`Delete trainee "${trainee.name}"?`)) {
      return;
    }
    deleteMutation.mutate(trainee._id);
  }

  const enrolledSessionsForView = viewingTrainee
    ? sessionsByTrainee[viewingTrainee._id] || []
    : [];

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1>Trainees</h1>
          <p className="page-subtitle">
            {isAdmin
              ? 'View, add, edit, assign training sessions, update status, and delete trainees.'
              : 'Browse and search trainees by name or email.'}
          </p>
        </div>

        {isAdmin && (
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            + Add Trainee
          </button>
        )}
      </div>

      <div className="filters-bar">
        <input
          type="search"
          className="filter-input"
          placeholder="Search trainees by name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          className="filter-select"
          value={sessionFilter}
          onChange={(e) => setSessionFilter(e.target.value)}
          aria-label="Filter by training session"
        >
          <option value="">All Training Sessions</option>
          {allSessions.map((s) => (
            <option key={s._id} value={s._id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {actionError && <div className="alert alert-error">{actionError}</div>}

      {traineesQuery.isLoading ? (
        <div className="state-card">
          <div className="spinner" />
          <p>Loading trainees...</p>
        </div>
      ) : traineesQuery.error ? (
        <div className="state-card state-error">
          <p>{traineesQuery.error.message || 'Failed to load trainees'}</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => traineesQuery.refetch()}
          >
            Retry
          </button>
        </div>
      ) : trainees.length === 0 ? (
        <div className="state-card">
          <h3>No trainees found</h3>
          <p>
            {search || sessionFilter
              ? 'No trainees match your search or session filter.'
              : 'Add your first trainee to get started.'}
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
                  <th>Phone</th>
                  <th>Training Session</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {trainees.map((trainee) => {
                  const status = trainee.status || 'Active';
                  const enrolledSessions = sessionsByTrainee[trainee._id] || [];
                  return (
                    <tr key={trainee._id}>
                      <td className="cell-title">{trainee.name}</td>
                      <td>{trainee.email}</td>
                      <td>{trainee.phone || '-'}</td>
                      <td>
                        {enrolledSessions.length === 0 ? (
                          <span className="text-muted">Not enrolled</span>
                        ) : (
                          <div className="session-tag-list">
                            {enrolledSessions.map((s) => (
                              <span key={s._id} className="capacity-pill">
                                {s.name}
                              </span>
                            ))}
                          </div>
                        )}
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
                            onClick={() => setViewingTraineeId(trainee._id)}
                          >
                            View
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => openEditModal(trainee)}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                disabled={statusMutation.isPending}
                                onClick={() => handleToggleStatus(trainee)}
                              >
                                {status === 'Active' ? 'Set Inactive' : 'Set Active'}
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                disabled={deleteMutation.isPending}
                                onClick={() => handleDelete(trainee)}
                              >
                                Delete
                              </button>
                            </>
                          )}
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

      {viewingTrainee && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h2>Trainee Details</h2>
              <button
                type="button"
                className="modal-close"
                onClick={() => setViewingTraineeId(null)}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            <dl className="detail-grid">
              <div>
                <dt>Name</dt>
                <dd>{viewingTrainee.name}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{viewingTrainee.email}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>{viewingTrainee.phone || '-'}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{viewingTrainee.status || 'Active'}</dd>
              </div>
            </dl>

            <div className="enrolled-list">
              <h3>Enrolled Training Sessions ({enrolledSessionsForView.length})</h3>
              {enrolledSessionsForView.length === 0 ? (
                <p className="empty-inline">Not enrolled in any training session yet.</p>
              ) : (
                <ul>
                  {enrolledSessionsForView.map((s) => (
                    <li key={s._id}>
                      <div>
                        <strong>{s.name}</strong>
                        <span>
                          {s.status} • Instructor: {s.instructor?.name || 'TBA'}
                        </span>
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
                onClick={() => setViewingTraineeId(null)}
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
              <h2>{editingTrainee ? 'Edit Trainee' : 'Add Trainee'}</h2>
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
                <label htmlFor="trainee-name">Full Name</label>
                <input
                  id="trainee-name"
                  type="text"
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="trainee-email">Email Address</label>
                <input
                  id="trainee-email"
                  type="email"
                  value={formState.email}
                  onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="trainee-phone">Phone</label>
                  <input
                    id="trainee-phone"
                    type="text"
                    value={formState.phone}
                    onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="trainee-status">Status</label>
                  <select
                    id="trainee-status"
                    value={formState.status}
                    onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="trainee-session">
                  Training Session <span className="optional-label">(Select batch)</span>
                </label>
                <select
                  id="trainee-session"
                  value={formState.sessionId}
                  onChange={(e) =>
                    setFormState({ ...formState, sessionId: e.target.value })
                  }
                >
                  <option value="">
                    {allSessions.length === 0
                      ? 'No training sessions created yet'
                      : 'Select a training session (optional)'}
                  </option>
                  {allSessions.map((s) => {
                    const enrolled = s.trainees?.length || 0;
                    const alreadyInThis =
                      editingTrainee &&
                      (s.trainees || []).some((t) => t._id === editingTrainee._id);
                    const isFull = enrolled >= s.maxCapacity;
                    const isCancelled = s.status === 'Cancelled';
                    const disabled = !alreadyInThis && (isFull || isCancelled);

                    return (
                      <option key={s._id} value={s._id} disabled={disabled}>
                        {s.name} ({enrolled}/{s.maxCapacity} seats — {s.status}
                        {isFull && !alreadyInThis ? ' - Full' : ''})
                      </option>
                    );
                  })}
                </select>
              </div>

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
                  disabled={saveTraineeMutation.isPending}
                >
                  {saveTraineeMutation.isPending
                    ? 'Saving...'
                    : editingTrainee
                      ? 'Save Changes'
                      : 'Add Trainee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
