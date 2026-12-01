# Training Session Management Portal (MERN Stack)

A full-stack MERN application to manage training sessions, instructors, and trainee enrolments with role-based access control (`Admin` and `Instructor`), request/form validation, and Docker Compose support.

---

## Tech Stack

- **Frontend**: React 19, Vite, React Router (`ProtectedRoute` / `PublicRoute`), Redux Toolkit, TanStack Query, Yup
- **Backend**: Node.js, Express.js, MongoDB (Mongoose), Joi validation, `crypto.scrypt` password hashing, HMAC-SHA256 JWT stored in `httpOnly` cookies
- **Containerization**: Docker (`server/Dockerfile`, `client/Dockerfile`) & `docker-compose.yml`

---

## Features Implemented

### Authentication & Authorization
- Public Home page (`/`) with live MongoDB session/metric overview, Login (`/login`), and Register (`/register`) for `Admin` and `Instructor` roles.
- JWT stored in `httpOnly` cookies (`credentials: 'include'`) instead of exposing tokens in `localStorage` or browser headers.
- Backend RBAC enforcement:
  - **Admin**: Full access to dashboard, all training sessions, instructors, trainees, and enrolments.
  - **Instructor**: Scoped access to view and update status/description of **only their assigned sessions** (`403 Forbidden` on other instructors' sessions or admin actions).
  - Profile menu for updating name/email/specialization and logging out.

### Dashboard
- Displays **Total Sessions**, **Upcoming / Active Sessions**, **Completed Sessions**, **Total Trainees**, **Total Instructors** (Admin), status breakdown (`Scheduled`, `In Progress`, `Completed`, `Cancelled`), and scheduled/recent sessions table.

### Training Session Management
- Create, view, edit, and delete training sessions (Admin).
- Search sessions by name/description and filter by instructor and status.
- Enrol and unenrol trainees with duplicate enrolment prevention and maximum capacity enforcement.
- Instructors can search/filter their assigned sessions, view details, and update status/description.

### Instructor & Trainee Management
- Admin can create, view, edit, toggle `Active`/`Inactive` status, and delete instructors (protected if sessions are assigned).
- Admin can add, view, edit, toggle status, and delete trainees, with a **Training Session** dropdown to assign/enrol trainees directly into active sessions (respecting capacity limits) and search/filter by name, email, or session.

### UX & Validation
- Loading, empty, and error states with retry actions across views.
- Responsive sidebar + topbar workspace layout.
- Server-side **Joi** validation and client-side **Yup** validation.

---

## Environment Variables

### Server (`server/.env`)
```env
PORT=5000
MONGODBURL=mongodb://localhost:27017/demo
JWT_SECRET=mern_training_portal_secret_2026
CLIENT_URL=http://localhost:5173
```

### Client (`client/.env`)
```env
VITE_SERVER_URL=http://localhost:5000
```

---

## Setup & Running Locally

### Option 1: Docker Compose (Recommended)
```bash
docker compose up --build
```
- Client: `http://localhost:5173`
- Server: `http://localhost:5000`
- MongoDB: `localhost:27017`

To seed sample instructors, trainees, and sessions inside the running server container:
```bash
docker exec -it mern_server npm run seed
```

### Option 2: Manual Local Setup
1. **Start MongoDB** locally on `mongodb://localhost:27017/demo`.
2. **Backend**:
   ```bash
   cd server
   cp .env.example .env
   npm install
   npm run seed   # Optional: seeds sample Admin, Instructors, Trainees, and Sessions
   npm start
   ```
3. **Frontend**:
   ```bash
   cd client
   cp .env.example .env
   npm install
   npm run dev
   ```

---

## Sample Credentials (after `npm run seed`)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@portal.com` | `Admin@123` |
| Instructor | `rahul@portal.com` | `Instructor@123` |
| Instructor | `priya@portal.com` | `Instructor@123` |

*(On server startup without `npm run seed`, `server/helpers/createAdmin.js` ensures a default Admin exists if none is present.)*

---

## Architecture Decisions & Notes
- **Existing Structure Extended**: Preserved modular `server/app/<module>/{model,controller,validation}/` and `server/routes/` structure alongside `client/src/{services,store,validations,components}/`.
- **HttpOnly Cookie Auth**: Tokens are set via `httpOnly` cookies on login/register and cleared on logout; `auth/me` restores Redux state cleanly on page reload.
- **Zero-dependency Crypto Auth**: Built-in Node `crypto.scryptSync` and HMAC-SHA256 JWT helpers ensure secure hashing and token signing.
- **AI Usage**: AI tooling was used to accelerate scaffolding of REST routes, Joi/Yup schemas, Redux/TanStack Query integration, and responsive UI components, followed by local verification (`oxlint`, `vite build`, and live Node/Express RBAC integration checks).
