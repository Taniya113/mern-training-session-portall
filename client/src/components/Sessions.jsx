import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { sessionService, traineeService, userService } from '../services';
import {
  adminSessionSchema,
  enrolSchema,
  instructorSessionSchema,
  validateWithYup,
} from '../validations/schemas';

const SESSION_STATUSES = ['Scheduled', 'In Progress', 'Completed', 'Cancelled'];

function formatDateTime(value) {
  if (!value) return '-';
  return new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function toDateTimeLocalInput(value) {
  if (!value) return '';
  const d = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function getStatusClass(status) {
  return `status-badge status-${status.toLowerCase().replace(/\s+/g, '-')}`;
}

export default function Sessions() {
  const user = useSelector((state) => state.auth.user);
  const isAdmin = user?.role === 'Admin';
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [instructorFilter, setInstructorFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState(null);
  const [formState, setFormState] = useState({
    name: '',
    description: '',
    instructor: '',
    dateTime: '',
    maxCapacity: 10,
    status: 'Scheduled',
  });
  const [formError, setFormError] = useState('');

  const [enrolModalSessionId, setEnrolModalSessionId] = useState(null);
  const [viewingSessionId, setViewingSessionId] = useState(null);
  const [selectedTraineeId, setSelectedTraineeId] = useState('');
  const [enrolError, setEnrolError] = useState('');
  const [actionError, setActionError] = useState('');

  const filters = {
    search,
    instructor: isAdmin ? instructorFilter : '',
    status: statusFilter,
  };

  const sessionsQuery = useQuery({
    queryKey: ['sessions', filters],
    queryFn: () => sessionService.getAll(filters),
  });

  const instructorsQuery = useQuery({
    queryKey: ['instructors'],
    queryFn: () => userService.getInstructors(),
    enabled: isAdmin,
  });

  const traineesQuery = useQuery({
    queryKey: ['trainees', ''],
    queryFn: () => traineeService.getAll(''),
  });

  const saveSessionMutation = useMutation({
    mutationFn: ({ id, payload }) =>
      id ? sessionService.update(id, payload) : sessionService.create(payload),
    onSuccess: () => {
      setFormModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['public-overview'] });
    },
    onError: (err) => {
      setFormError(err.message || 'Could not save session');
    },
  });

  const deleteSessionMutation = useMutation({
    mutationFn: (id) => sessionService.remove(id),
    onSuccess: () => {
      setActionError('');
      setViewingSessionId(null);
      setEnrolModalSessionId(null);
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['public-overview'] });
    },
    onError: (err) => {
      setActionError(err.message || 'Failed to delete session');
    },
  });

  const enrolMutation = useMutation({
    mutationFn: ({ sessionId, traineeId }) =>
      sessionService.enrolTrainee(sessionId, traineeId),
    onSuccess: () => {
      setSelectedTraineeId('');
      setEnrolError('');
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['public-overview'] });
    },
    onError: (err) => {
      setEnrolError(err.message || 'Failed to enrol trainee');
    },
  });

  const unenrolMutation = useMutation({
    mutationFn: ({ sessionId, traineeId }) =>
      sessionService.unenrolTrainee(sessionId, traineeId),
    onSuccess: () => {
      setEnrolError('');
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['public-overview'] });
    },
    onError: (err) => {
      setEnrolError(err.message || 'Failed to remove trainee');
    },
  });

  const sessions = sessionsQuery.data?.sessions || [];
  const instructors = instructorsQuery.data?.instructors || [];
  const trainees = traineesQuery.data?.trainees || [];
  const viewingSession = sessions.find((s) => s._id === viewingSessionId) || null;
  const enrolModalSession =
    sessions.find((s) => s._id === enrolModalSessionId) || null;

  function openCreateModal() {
    setEditingSession(null);
    setFormState({
      name: '',
      description: '',
      instructor: instructors[0]?._id || '',
      dateTime: toDateTimeLocalInput(new Date(Date.now() + 24 * 60 * 60 * 1000)),
      maxCapacity: 10,
      status: 'Scheduled',
    });
    setFormError('');
    setFormModalOpen(true);
  }

  function openEditModal(session) {
    setEditingSession(session);
    setFormState({
      name: session.name,
      description: session.description,
      instructor: session.instructor?._id || '',
      dateTime: toDateTimeLocalInput(session.dateTime),
      maxCapacity: session.maxCapacity,
      status: session.status,
    });
    setFormError('');
    setFormModalOpen(true);
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    setFormError('');

    const schema = isAdmin ? adminSessionSchema : instructorSessionSchema;
    const rawPayload = isAdmin
      ? {
          name: formState.name,
          description: formState.description,
          instructor: formState.instructor,
          dateTime: formState.dateTime,
          maxCapacity: Number(formState.maxCapacity),
          status: formState.status,
        }
      : {
          description: formState.description,
          status: formState.status,
        };

    const validation = await validateWithYup(schema, rawPayload);
    if (!validation.valid) {
      setFormError(validation.message);
      return;
    }

    saveSessionMutation.mutate({
      id: editingSession?._id,
      payload: validation.values,
    });
  }

  function handleDelete(session) {
    if (!window.confirm(`Delete session "${session.name}"?`)) {
      return;
    }
    deleteSessionMutation.mutate(session._id);
  }

  function openEnrolModal(session) {
    setEnrolModalSessionId(session._id);
    setSelectedTraineeId('');
    setEnrolError('');
  }

  async function handleEnrol(e) {
    e.preventDefault();
    setEnrolError('');

    const validation = await validateWithYup(enrolSchema, {
      traineeId: selectedTraineeId,
    });
    if (!validation.valid) {
      setEnrolError(validation.message);
      return;
    }

    enrolMutation.mutate({
      sessionId: enrolModalSession._id,
      traineeId: validation.values.traineeId,
    });
  }

  const enrolledIds = new Set(
    (enrolModalSession?.trainees || []).map((t) => t._id)
  );
  const availableTrainees = trainees.filter((t) => !enrolledIds.has(t._id));
  const enrolBusy = enrolMutation.isPending || unenrolMutation.isPending;

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1>Training Sessions</h1>
          <p className="page-subtitle">
            {isAdmin
              ? 'Create, schedule, filter, and manage training sessions and enrolments.'
              : 'View and update status for your assigned training sessions.'}
          </p>
        </div>

        {isAdmin && (
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            + Create Session
          </button>
        )}
      </div>

      <div className="filters-bar">
        <input
          type="search"
          className="filter-input"
          placeholder="Search sessions by name or description..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {isAdmin && (
          <select
            className="filter-select"
            value={instructorFilter}
            onChange={(e) => setInstructorFilter(e.target.value)}
            aria-label="Filter by instructor"
          >
            <option value="">All Instructors</option>
            {instructors.map((inst) => (
              <option key={inst._id} value={inst._id}>
                {inst.name}
              </option>
            ))}
          </select>
        )}

        <select
          className="filter-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
        >
          <option value="">All Statuses</option>
          {SESSION_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      {actionError && <div className="alert alert-error">{actionError}</div>}

      {sessionsQuery.isLoading ? (
        <div className="state-card">
          <div className="spinner" />
          <p>Loading sessions...</p>
        </div>
      ) : sessionsQuery.error ? (
        <div className="state-card state-error">
          <p>{sessionsQuery.error.message || 'Failed to load training sessions'}</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => sessionsQuery.refetch()}
          >
            Retry
          </button>
        </div>
      ) : sessions.length === 0 ? (
        <div className="state-card">
          <h3>No sessions found</h3>
          <p>Try adjusting your search or filter criteria.</p>
        </div>
      ) : (
        <div className="sessions-grid">
          {sessions.map((session) => {
            const enrolledCount = session.trainees?.length || 0;
            const isFull = enrolledCount >= session.maxCapacity;

            return (
              <article key={session._id} className="session-card">
                <div className="session-card-top">
                  <span className={getStatusClass(session.status)}>{session.status}</span>
                  <span className={`capacity-pill ${isFull ? 'full' : ''}`}>
                    {enrolledCount} / {session.maxCapacity} Enrolled
                  </span>
                </div>

                <h3>{session.name}</h3>
                <p className="session-desc">{session.description}</p>

                <dl className="session-meta">
                  <div>
                    <dt>Instructor</dt>
                    <dd>{session.instructor?.name || 'Unassigned'}</dd>
                  </div>
                  <div>
                    <dt>Date & Time</dt>
                    <dd>{formatDateTime(session.dateTime)}</dd>
                  </div>
                </dl>

                <div className="session-actions">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setViewingSessionId(session._id)}
                  >
                    View
                  </button>

                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => openEditModal(session)}
                  >
                    {isAdmin ? 'Edit' : 'Update Status'}
                  </button>

                  {isAdmin && (
                    <>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openEnrolModal(session)}
                      >
                        Trainees ({enrolledCount})
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={deleteSessionMutation.isPending}
                        onClick={() => handleDelete(session)}
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {viewingSession && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <div>
                <h2>{viewingSession.name}</h2>
                <p className="modal-subtitle">Session Details</p>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setViewingSessionId(null)}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            <p className="session-desc">{viewingSession.description}</p>

            <dl className="detail-grid">
              <div>
                <dt>Instructor</dt>
                <dd>{viewingSession.instructor?.name || 'Unassigned'}</dd>
              </div>
              <div>
                <dt>Date &amp; Time</dt>
                <dd>{formatDateTime(viewingSession.dateTime)}</dd>
              </div>
              <div>
                <dt>Capacity</dt>
                <dd>
                  {viewingSession.trainees?.length || 0} / {viewingSession.maxCapacity}
                </dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{viewingSession.status}</dd>
              </div>
            </dl>

            <div className="enrolled-list">
              <h3>Enrolled Trainees ({viewingSession.trainees?.length || 0})</h3>
              {(viewingSession.trainees || []).length === 0 ? (
                <p className="empty-inline">No trainees enrolled yet.</p>
              ) : (
                <ul>
                  {viewingSession.trainees.map((t) => (
                    <li key={t._id}>
                      <div>
                        <strong>{t.name}</strong>
                        <span>{t.email}</span>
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
                onClick={() => setViewingSessionId(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {formModalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h2>
                {editingSession
                  ? isAdmin
                    ? 'Edit Training Session'
                    : 'Update Assigned Session'
                  : 'Create Training Session'}
              </h2>
              <button
                type="button"
                className="modal-close"
                onClick={() => setFormModalOpen(false)}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            {formError && <div className="alert alert-error">{formError}</div>}

            <form onSubmit={handleFormSubmit} className="form-stack" noValidate>
              {isAdmin && (
                <div className="form-group">
                  <label htmlFor="session-name">Session Name</label>
                  <input
                    id="session-name"
                    type="text"
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    required
                  />
                </div>
              )}

              <div className="form-group">
                <label htmlFor="session-desc">Description</label>
                <textarea
                  id="session-desc"
                  rows="3"
                  value={formState.description}
                  onChange={(e) =>
                    setFormState({ ...formState, description: e.target.value })
                  }
                  required
                />
              </div>

              {isAdmin && (
                <>
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="session-instructor">Assigned Instructor</label>
                      <select
                        id="session-instructor"
                        value={formState.instructor}
                        onChange={(e) =>
                          setFormState({ ...formState, instructor: e.target.value })
                        }
                        required
                      >
                        <option value="">Select instructor</option>
                        {instructors.map((inst) => (
                          <option key={inst._id} value={inst._id}>
                            {inst.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label htmlFor="session-capacity">Max Capacity</label>
                      <input
                        id="session-capacity"
                        type="number"
                        min="1"
                        value={formState.maxCapacity}
                        onChange={(e) =>
                          setFormState({ ...formState, maxCapacity: e.target.value })
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="session-datetime">Date & Time</label>
                    <input
                      id="session-datetime"
                      type="datetime-local"
                      value={formState.dateTime}
                      onChange={(e) =>
                        setFormState({ ...formState, dateTime: e.target.value })
                      }
                      required
                    />
                  </div>
                </>
              )}

              <div className="form-group">
                <label htmlFor="session-status">Status</label>
                <select
                  id="session-status"
                  value={formState.status}
                  onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                >
                  {SESSION_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setFormModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saveSessionMutation.isPending}
                >
                  {saveSessionMutation.isPending
                    ? 'Saving...'
                    : editingSession
                      ? 'Save Changes'
                      : 'Create Session'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {enrolModalSession && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <div>
                <h2>Manage Enrolments</h2>
                <p className="modal-subtitle">
                  {enrolModalSession.name} ({enrolModalSession.trainees?.length || 0} /{' '}
                  {enrolModalSession.maxCapacity})
                </p>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setEnrolModalSessionId(null)}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            {enrolError && <div className="alert alert-error">{enrolError}</div>}

            <form onSubmit={handleEnrol} className="enrol-form" noValidate>
              <select
                value={selectedTraineeId}
                onChange={(e) => setSelectedTraineeId(e.target.value)}
                disabled={
                  enrolBusy ||
                  (enrolModalSession.trainees?.length || 0) >= enrolModalSession.maxCapacity
                }
              >
                <option value="">
                  {(enrolModalSession.trainees?.length || 0) >=
                  enrolModalSession.maxCapacity
                    ? 'Session at full capacity'
                    : availableTrainees.length === 0
                      ? 'All trainees already enrolled'
                      : 'Select a trainee to enrol...'}
                </option>
                {availableTrainees.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name} ({t.email})
                  </option>
                ))}
              </select>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={
                  enrolBusy ||
                  !selectedTraineeId ||
                  (enrolModalSession.trainees?.length || 0) >= enrolModalSession.maxCapacity
                }
              >
                {enrolMutation.isPending ? 'Enrolling...' : 'Enrol'}
              </button>
            </form>

            <div className="enrolled-list">
              <h3>Enrolled Trainees</h3>
              {(enrolModalSession.trainees || []).length === 0 ? (
                <p className="empty-inline">No trainees enrolled yet.</p>
              ) : (
                <ul>
                  {enrolModalSession.trainees.map((t) => (
                    <li key={t._id}>
                      <div>
                        <strong>{t.name}</strong>
                        <span>{t.email}</span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={enrolBusy}
                        onClick={() =>
                          unenrolMutation.mutate({
                            sessionId: enrolModalSession._id,
                            traineeId: t._id,
                          })
                        }
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
