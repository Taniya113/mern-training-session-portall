import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { sessionService } from '../services';

function formatDateTime(value) {
  if (!value) return '-';
  return new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function getStatusClass(status) {
  return `status-badge status-${status.toLowerCase().replace(/\s+/g, '-')}`;
}

export default function Dashboard() {
  const user = useSelector((state) => state.auth.user);
  const isAdmin = user?.role === 'Admin';
  const navigate = useNavigate();

  const dashboardQuery = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => sessionService.getDashboardStats(),
  });

  const sessionsQuery = useQuery({
    queryKey: ['sessions', { search: '', instructor: '', status: '' }],
    queryFn: () => sessionService.getAll(),
  });

  const isLoading = dashboardQuery.isLoading || sessionsQuery.isLoading;
  const error = dashboardQuery.error || sessionsQuery.error;

  if (isLoading) {
    return (
      <div className="state-card">
        <div className="spinner" />
        <p>Loading dashboard overview...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="state-card state-error">
        <p>{error.message || 'Failed to load dashboard'}</p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            dashboardQuery.refetch();
            sessionsQuery.refetch();
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  const stats = dashboardQuery.data?.stats || {
    totalSessions: 0,
    upcomingSessions: 0,
    scheduledSessions: 0,
    inProgressSessions: 0,
    completedSessions: 0,
    cancelledSessions: 0,
    totalTrainees: 0,
    totalInstructors: 0,
  };
  const recentSessions = (sessionsQuery.data?.sessions || []).slice(0, 6);

  const statCards = [
    {
      label: isAdmin ? 'Total Sessions' : 'My Assigned Sessions',
      value: stats.totalSessions,
      tone: 'indigo',
    },
    {
      label: 'Upcoming Sessions',
      value: stats.upcomingSessions,
      tone: 'amber',
    },
    {
      label: 'Completed Sessions',
      value: stats.completedSessions,
      tone: 'emerald',
    },
    {
      label: 'Total Trainees',
      value: stats.totalTrainees,
      tone: 'sky',
    },
    ...(isAdmin
      ? [
          {
            label: 'Total Instructors',
            value: stats.totalInstructors,
            tone: 'indigo',
          },
        ]
      : []),
  ];

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="page-subtitle">
            Welcome back, <strong>{user?.name}</strong>.{' '}
            {isAdmin
              ? 'Live organization-wide training overview from MongoDB.'
              : 'Live overview of your assigned training sessions.'}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => navigate('/sessions')}
        >
          View All Sessions
        </button>
      </div>

      <section className="stats-grid" aria-label="Summary statistics">
        {statCards.map((card) => (
          <div key={card.label} className={`stat-card stat-${card.tone}`}>
            <span className="stat-label">{card.label}</span>
            <strong className="stat-value">{card.value}</strong>
          </div>
        ))}
      </section>

      <section className="status-strip" aria-label="Session status breakdown">
        <span className="status-badge status-scheduled">
          Scheduled: {stats.scheduledSessions ?? 0}
        </span>
        <span className="status-badge status-in-progress">
          In Progress: {stats.inProgressSessions ?? 0}
        </span>
        <span className="status-badge status-completed">
          Completed: {stats.completedSessions ?? 0}
        </span>
        <span className="status-badge status-cancelled">
          Cancelled: {stats.cancelledSessions ?? 0}
        </span>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2>{isAdmin ? 'Scheduled & Recent Sessions' : 'My Sessions'}</h2>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => navigate('/sessions')}
          >
            Manage
          </button>
        </div>

        {recentSessions.length === 0 ? (
          <div className="empty-inline">No training sessions found yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Session</th>
                  <th>Instructor</th>
                  <th>Date & Time</th>
                  <th>Capacity</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentSessions.map((session) => (
                  <tr key={session._id}>
                    <td>
                      <div className="cell-title">{session.name}</div>
                      <div className="cell-sub">{session.description}</div>
                    </td>
                    <td>{session.instructor?.name || '-'}</td>
                    <td>{formatDateTime(session.dateTime)}</td>
                    <td>
                      {session.trainees?.length || 0} / {session.maxCapacity}
                    </td>
                    <td>
                      <span className={getStatusClass(session.status)}>
                        {session.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
