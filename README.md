# Job Application Tracker (MERN)

A small, full-stack MERN application built to solve a practical problem: **job seekers lose track of where they applied, each application's current status, and when to follow up.**

Each registered user gets a private dashboard where they can create, view, edit, delete, search, filter, and sort their own job applications.

---

## Features

- **Authentication**: Register, log in, and log out using JWT (with expiration) and `bcryptjs` password hashing.
  - Passwords must be 8–64 characters.
  - Expired or invalid tokens automatically log the user out on the frontend.
- **Per-User Data Isolation**: Every application is linked to its owner. Requesting, updating, or deleting another user's application returns `404 Not Found`.
- **Full CRUD**: Create, view, edit, and delete job applications with:
  - `company` (required, max 100 chars)
  - `role` (required, max 100 chars)
  - `status` (`Applied`, `Interview`, `Offer`, `Rejected`)
  - `dateApplied` (required, `YYYY-MM-DD`, stored/formatted in UTC to prevent day shifts)
  - `followUpDate` (optional, `YYYY-MM-DD`, flags due follow-ups)
  - `notes` (optional, max 1000 chars)
- **Search, Filter & Sort**:
  - Search by company or role (case-insensitive, regex special characters escaped)
  - Filter by status (via dropdown or clickable dashboard cards)
  - Sort by date applied (newest/oldest) or follow-up date (soonest/latest, with applications lacking a follow-up date placed last)
- **Dashboard Summary**: Count per status (`Applied`, `Interview`, `Offer`, `Rejected`) plus `Total`, computed with a MongoDB aggregation pipeline (`$match` by `ObjectId` + `$group`).
- **Validation & Error Handling**: Validation on both frontend forms and backend routes (`express-validator` + Mongoose validators including `runValidators: true` on updates), plus a central Express error handler returning consistent JSON and proper HTTP status codes (`400`, `401`, `404`, `409`, `500`).
- **Responsive UI States**: Loading spinner, empty states (new user vs. no search matches), inline delete confirmation, and error banner with retry.

---

## Tech Stack & Architecture

- **Frontend (`/client`)**: React 18, Vite, React Router 6, native `fetch` API, plain responsive CSS
- **Backend (`/server`)**: Node.js, Express 4, Mongoose 8, `bcryptjs`, `jsonwebtoken`, `express-validator`, `cors`, `dotenv`
- **Database**: MongoDB (Atlas for local dev/runtime; `mongodb-memory-server` for automated tests)
- **Testing**: Jest + Supertest

```text
friggaTask/
├── .gitignore
├── README.md
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── app.js                     # Express app setup (exported for Supertest)
│   │   ├── server.js                  # Connects to MongoDB & starts listener
│   │   ├── config/db.js               # Mongoose connection helper
│   │   ├── models/
│   │   │   ├── User.js                # User schema + bcrypt pre-save hook
│   │   │   └── Application.js         # Application schema + owner index
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js      # JWT verification -> req.user
│   │   │   ├── validateMiddleware.js  # Formats express-validator errors -> 400
│   │   │   └── errorHandler.js        # 404 + central error handler
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   └── applicationController.js
│   │   └── routes/
│   │       ├── authRoutes.js
│   │       └── applicationRoutes.js
│   └── tests/
│       ├── setup.js                   # In-memory MongoDB lifecycle
│       ├── health.test.js
│       ├── auth.test.js
│       └── applications.test.js
└── client/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── api/api.js                 # fetch wrapper + Bearer token + 401 auto-logout
        ├── context/AuthContext.jsx    # Auth state & session verification
        ├── components/
        │   ├── ProtectedRoute.jsx
        │   ├── Navbar.jsx
        │   ├── StatusSummary.jsx
        │   ├── FilterBar.jsx
        │   ├── ApplicationForm.jsx
        │   └── ApplicationList.jsx
        └── pages/
            ├── LoginPage.jsx
            ├── RegisterPage.jsx
            └── DashboardPage.jsx
```

---

## API Overview

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check (`200`) |
| `POST` | `/api/auth/register` | Public | Register user (`201`, `400`, `409`) |
| `POST` | `/api/auth/login` | Public | Log in & get JWT (`200`, `400`, `401`) |
| `POST` | `/api/auth/logout` | Bearer | Stateless logout confirmation (`200`, `401`) |
| `GET` | `/api/auth/me` | Bearer | Current user profile (`200`, `401`) |
| `GET` | `/api/applications/stats` | Bearer | Counts per status + total (`200`) |
| `GET` | `/api/applications` | Bearer | List with `search`, `status`, `sort` (`200`, `400`) |
| `GET` | `/api/applications/:id` | Bearer | Get single application (`200`, `400`, `404`) |
| `POST` | `/api/applications` | Bearer | Create application (`201`, `400`) |
| `PUT` | `/api/applications/:id` | Bearer | Update allowlisted fields (`200`, `400`, `404`) |
| `DELETE` | `/api/applications/:id` | Bearer | Delete application (`200`, `400`, `404`) |

---

## Installation & Run Steps

### Prerequisites
- Node.js 18+ and npm
- A MongoDB connection string (e.g., MongoDB Atlas free cluster or local MongoDB)

### 1. Configure Environment Variables

Create `server/.env` from `server/.env.example`:
```bash
cp server/.env.example server/.env
```
Fill in your MongoDB URI and a strong random `JWT_SECRET`:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/job-tracker?retryWrites=true&w=majority
JWT_SECRET=your-long-random-secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

*(Optional)* Create `client/.env` from `client/.env.example` if your API runs on a different URL:
```bash
cp client/.env.example client/.env
```

### 2. Install Dependencies

```bash
cd server && npm install
cd ../client && npm install
```

*(If `mongodb-memory-server` postinstall hangs on a slow network, install server packages with `MONGOMS_DISABLE_POSTINSTALL=1 npm install` on macOS/Linux or `$env:MONGOMS_DISABLE_POSTINSTALL='1'; npm install` in PowerShell.)*

### 3. Run in Development

Start the backend (port `5000`):
```bash
cd server && npm run dev
```

In a second terminal, start the frontend (port `5173`):
```bash
cd client && npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Screenshots

- **Login / Register Page**: `![Login Page](docs/screenshots/login.png)` *(placeholder — add your screenshot)*
- **Dashboard & Status Counts**: `![Dashboard](docs/screenshots/dashboard.png)` *(placeholder — add your screenshot)*
- **Add / Edit Application Form**: `![Application Form](docs/screenshots/form.png)` *(placeholder — add your screenshot)*
- **Mobile Responsive View**: `![Mobile View](docs/screenshots/mobile.png)` *(placeholder — add your screenshot)*

---

## Testing

Run the Jest + Supertest API test suite:
```bash
cd server && npm test
```

Tests run against an in-memory MongoDB (`mongodb-memory-server`), so they do not touch your Atlas database. They cover:
- Server health check, unknown route `404`, malformed JSON `400`
- User registration, bcrypt password hashing, JWT expiry, duplicate email `409`, 8–64 char password validation
- Login success/failure (`401`), `/api/auth/me` with valid/missing/invalid/expired tokens, logout
- Full applications CRUD, UTC date round-trip (no day shift), ignoring spoofed `user` field on create/update
- Blocking cross-user read/update/delete with `404` (not `403`)
- Validation errors on create, update, query params, and invalid ObjectId
- Escaped regex search, status filtering, follow-up sorting with missing dates last
- Per-user status count aggregation (`/api/applications/stats`)

---

## Known Limitations

- **JWT stored in `localStorage`**: Easier to inspect and implement for a small assessment, but vulnerable to XSS compared to `httpOnly`, `Secure`, `SameSite` cookies.
- **No login rate limiting**: Repeated failed login attempts are not throttled; a production app should add rate limiting (e.g., `express-rate-limit`).
- **Stateless logout**: Logging out discards the token on the client without server-side token revocation/blacklisting.
- **No pagination**: All matching applications for a user are returned in one response.
- **No automated frontend tests or email reminders**: Verification of the UI is manual; follow-up dates are highlighted visually inside the app rather than sent by email.

---

## Code0 Usage

### Entry 1
- **Activity:**
- **How Code0 helped:**
- **What I verified:**
- **Outcome:**

### Entry 2
- **Activity:**
- **How Code0 helped:**
- **What I verified:**
- **Outcome:**

### Entry 3
- **Activity:**
- **How Code0 helped:**
- **What I verified:**
- **Outcome:**

### Entry 4
- **Activity:**
- **How Code0 helped:**
- **What I verified:**
- **Outcome:**

### Entry 5
- **Activity:**
- **How Code0 helped:**
- **What I verified:**
- **Outcome:**
