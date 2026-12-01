import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import authHero from '../assets/auth-hero.jpg';
import { sessionService } from '../services';

function formatDateTime(value) {
  if (!value) return '-';
  return new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export default function Home() {
  const { isAuthenticated } = useSelector((state) => state.auth);

  const overviewQuery = useQuery({
    queryKey: ['public-overview'],
    queryFn: () => sessionService.getPublicOverview(),
  });

  const stats = overviewQuery.data?.stats || {};
  const upcomingSessions = overviewQuery.data?.upcomingSessions || [];

  return (
    <div className="home-page">
      <header className="home-nav">
        <div className="home-nav-inner">
          <div className="navbar-brand">
            <span className="brand-dot" />
            <span className="brand-name">Training Portal</span>
          </div>

          <div className="home-nav-actions">
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn btn-primary">
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline">
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary">
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="home-main">
        <section className="home-hero">
          <div className="home-hero-text">
            <span className="brand-pill">MERN Training Session Portal</span>
            <h1>Manage Instructors, Trainees &amp; Training Sessions in One Place</h1>
            <p>
              A unified portal for organizations to schedule training workshops,
              assign instructors, enrol trainees with capacity safeguards, and
              track session progress effortlessly.
            </p>

            <div className="home-hero-cta">
              {isAuthenticated ? (
                <Link to="/dashboard" className="btn btn-primary">
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/register" className="btn btn-primary">
                    Sign Up Free
                  </Link>
                  <Link to="/login" className="btn btn-outline">
                    Login to Account
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="home-hero-media">
            <img
              src={authHero}
              alt="Training session management portal preview"
              className="home-hero-image"
            />
          </div>
        </section>

        <section className="stats-grid" aria-label="Live portal metrics">
          <div className="stat-card stat-indigo">
            <span className="stat-label">Total Sessions</span>
            <strong className="stat-value">
              {overviewQuery.isLoading ? '...' : stats.totalSessions ?? 0}
            </strong>
          </div>
          <div className="stat-card stat-amber">
            <span className="stat-label">Upcoming / Active</span>
            <strong className="stat-value">
              {overviewQuery.isLoading ? '...' : stats.upcomingSessions ?? 0}
            </strong>
          </div>
          <div className="stat-card stat-emerald">
            <span className="stat-label">Instructors</span>
            <strong className="stat-value">
              {overviewQuery.isLoading ? '...' : stats.totalInstructors ?? 0}
            </strong>
          </div>
          <div className="stat-card stat-sky">
            <span className="stat-label">Registered Trainees</span>
            <strong className="stat-value">
              {overviewQuery.isLoading ? '...' : stats.totalTrainees ?? 0}
            </strong>
          </div>
        </section>

        <section className="panel" aria-label="Upcoming training sessions">
          <div className="panel-header">
            <h2>Live Upcoming Sessions</h2>
            <Link
              to={isAuthenticated ? '/sessions' : '/login'}
              className="btn btn-outline btn-sm"
              style={{ textDecoration: 'none' }}
            >
              {isAuthenticated ? 'Manage Sessions' : 'Sign In to Enrol'}
            </Link>
          </div>

          {overviewQuery.isLoading ? (
            <div className="empty-inline">Loading live sessions...</div>
          ) : overviewQuery.error ? (
            <div className="empty-inline">
              Unable to load live sessions right now.
            </div>
          ) : upcomingSessions.length === 0 ? (
            <div className="empty-inline">
              No upcoming sessions scheduled yet.
            </div>
          ) : (
            <div className="home-sessions-grid">
              {upcomingSessions.map((session) => (
                <article key={session._id} className="home-feature-card">
                  <div className="session-card-top">
                    <span
                      className={`status-badge status-${session.status
                        .toLowerCase()
                        .replace(/\s+/g, '-')}`}
                    >
                      {session.status}
                    </span>
                    <span className="capacity-pill">
                      {session.enrolledCount} / {session.maxCapacity} Seats
                    </span>
                  </div>
                  <h3>{session.name}</h3>
                  <p>{session.description}</p>
                  <div className="home-session-meta">
                    <span>Instructor: {session.instructorName}</span>
                    <span>{formatDateTime(session.dateTime)}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
