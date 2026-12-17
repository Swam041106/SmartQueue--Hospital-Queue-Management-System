# 🏥 SmartQueue — Smart Hospital Queue Management System

**Digital appointments. Transparent queues. Smarter hospital operations.**

SmartQueue is a full-stack web application designed to streamline hospital queues by integrating online appointment booking, digital token generation, walk-in registration, live queue monitoring, and administrative analytics into a unified platform.

Instead of relying on physical queues and manual token management, patients can book appointments and monitor their estimated waiting time remotely, while hospital staff can manage patient flow through a dedicated dashboard.

## ✨ Key Highlights

- **Digital token generation** — unique, sequential tokens for every service and appointment date.
- **Live queue tracking** — monitor the current token, queue position, and estimated waiting time through periodic updates.
- **Unified patient flow** — online appointments and walk-in patients share the same service queue.
- **Role-based dashboards** — dedicated interfaces for patients, hospital staff, and administrators.
- **Concurrency-safe booking** — PostgreSQL transactions and advisory locks help prevent duplicate token numbers during simultaneous bookings.
- **In-app notifications** — appointment confirmations, cancellations, rescheduling, and queue status updates.
- **Hospital analytics** — monitor patient volume, queue outcomes, walk-in waiting times, and service duration.
- **Excel data integration** — bulk import hospital and service data from spreadsheets.

## 👥 User Roles & Features

| Patient | Hospital Staff | Administrator |
| --- | --- | --- |
| Register and sign in | View assigned service queues | Manage hospitals and services |
| Search hospitals and services | Register walk-in patients | Create and manage user accounts |
| Book an appointment and receive a token | Call the next patient | Assign staff to service counters |
| Track tokens, queue position, and estimated wait | Mark patients served, skipped, or absent | Configure daily token limits and average service times |
| Cancel or reschedule waiting appointments | View queue statistics | Generate date-range operational reports |
| Receive in-app notifications | Monitor active patients | Activate or deactivate accounts and services |

## ⚙️ How SmartQueue Works

1. A patient selects a hospital, service, and appointment date.
2. The backend validates availability, booking restrictions, and the daily token limit.
3. A unique token is generated transactionally, starting from 1 for each service and date.
4. The patient tracks their queue position and estimated waiting time.
5. Hospital staff register walk-ins, call patients in token order, and update appointment status.
6. Administrative reports consolidate queue outcomes and service-performance metrics.

### Queue Management Logic

SmartQueue uses a **first-come, first-served (FCFS)** approach based on sequential token numbers. Staff call the lowest-numbered waiting token, and the system requires completion of the current called patient before calling another.

Patient wait-time estimation:

```text
Estimated waiting time = Number of active tokens ahead × Average service duration
```

The public queue estimate for a new joiner also includes the patient currently being served.

Live queue information is refreshed through periodic API polling (approximately 4–5 seconds). Estimates are rule-based and may vary according to actual service duration.

Online bookings are allowed within the next 14 days, subject to service availability and daily token limits. A patient cannot hold multiple active tokens for the same service and date.

## 🛠️ Tech Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, React Router, Lucide React |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| APIs | RESTful JSON APIs |
| Authentication | JSON Web Tokens (JWT), bcryptjs |
| Security & validation | Helmet, CORS, express-validator, role-based access control |
| Data import | ExcelJS |
| Development | npm, Nodemon, dotenv |

## 🏗️ System Architecture

```mermaid
flowchart TD
    P[Patient Dashboard] --> UI[React Web Application]
    S[Staff Dashboard] --> UI
    A[Admin Dashboard] --> UI
    UI -->|REST API / JWT| API[Node.js + Express]
    API --> AUTH[Authentication and Role-Based Access]
    API --> Q[Booking and Queue Management]
    API --> N[Notifications and Reports]
    AUTH --> DB[(PostgreSQL)]
    Q --> DB
    N --> DB
    X[Excel Hospital and Service Data] -->|Import Script| DB
```

The frontend and backend are separated. The backend exposes a stateless, versioned JSON REST API under `/api/v1`, authenticated with bearer JWTs. Other clients, including Java/Android applications, can reuse this API without modifying the backend.

## 🔐 Security & Data Integrity

- Password hashing using bcryptjs.
- JWT-based session authentication and server-side role authorization.
- Staff access restricted to assigned service counters.
- Parameterized database queries and input validation.
- Transactional appointment booking and rescheduling.
- PostgreSQL advisory locks for safe token allocation under concurrent requests.
- Unique database constraint on service, appointment date, and token number.

## 🗂️ Project Structure

```text
SmartQueue/
├── client/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Admin.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Patient.jsx
│   │   │   └── Staff.jsx
│   │   ├── App.jsx
│   │   ├── api.js
│   │   ├── auth.jsx
│   │   └── index.css
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── data/excel/
│   │   ├── hospitals.xlsx
│   │   └── services.xlsx
│   ├── scripts/
│   │   ├── import-excel.js
│   │   ├── migrate.js
│   │   └── seed-admin.js
│   ├── sql/
│   │   └── schema.sql
│   ├── src/
│   │   ├── routes/
│   │   │   ├── admin.js
│   │   │   ├── auth.js
│   │   │   ├── patient.js
│   │   │   └── staff.js
│   │   ├── db.js
│   │   ├── mw.js
│   │   ├── queue.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js and npm (Node.js 20+ recommended for local development)
- PostgreSQL running locally
- Git, if cloning the repository

Clone or download the repository and open a terminal in the project root.

### 1. Create the database

```bash
psql -U postgres -c "CREATE DATABASE smartqueue;"
```

### 2. Set up the backend

```bash
cd server
npm install
cp .env.example .env
```

On Windows, copy `.env.example` to `.env` manually or use `Copy-Item .env.example .env` in PowerShell.

Configure the following variables in `server/.env`:

```dotenv
PORT=5000
DATABASE_URL=postgresql://postgres:YOUR_DB_PASSWORD@localhost:5432/smartqueue
JWT_SECRET=replace_with_a_long_random_secret_at_least_32_characters
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
ADMIN_NAME=Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace_with_a_strong_password
TZ=Asia/Kolkata
```

Replace the example credentials and secret with your own values. Never commit the actual `.env` file.

Initialize the database and create the administrator account:

```bash
npm run migrate
npm run seed:admin
```

Optional: import the included hospital and service spreadsheets.

```bash
npm run import:excel
```

Start the backend:

```bash
npm run dev
```

Backend health check: http://localhost:5000/api/v1/health

### 3. Set up the frontend

Open another terminal in the project root:

```bash
cd client
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

### 4. Try the application

1. Sign in using the administrator credentials configured in `.env`.
2. Add a hospital and service if you did not import the sample data.
3. Create a staff account and assign it to a service.
4. Register a patient account from the login screen.
5. Book an appointment and test queue tracking and staff operations.

## 📡 API Overview

All routes use the prefix `/api/v1`.

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/auth/register` | Register a patient |
| POST | `/auth/login` | Authenticate and receive a JWT |
| GET | `/auth/me` | Retrieve the authenticated user |
| GET | `/hospitals` | Browse and search hospitals |
| GET | `/services` | Browse and search services |
| GET | `/queue/:id` | Get the current service queue |
| POST | `/appointments` | Book an appointment |
| GET | `/appointments/mine` | View personal appointments |
| POST | `/appointments/:id/cancel` | Cancel an appointment |
| POST | `/appointments/:id/reschedule` | Reschedule an appointment |
| GET | `/notifications` | Retrieve in-app notifications |
| POST | `/notifications/read-all` | Mark notifications as read |
| GET | `/staff/services` | List services assigned to the staff member |
| GET | `/staff/queue/:sid` | View assigned active queue |
| POST | `/staff/call-next` | Call the next token |
| POST | `/staff/walkin` | Register a walk-in patient |
| POST | `/staff/appointments/:id/status` | Update the appointment status |
| GET, POST | `/admin/hospitals` | List or create hospitals |
| PUT, DELETE | `/admin/hospitals/:id` | Update or delete a hospital |
| GET, POST | `/admin/services` | List or create services |
| PUT, DELETE | `/admin/services/:id` | Update or delete a service |
| GET, POST | `/admin/users` | List or create users |
| PATCH | `/admin/users/:id` | Update user role or active status |
| GET, POST | `/admin/assignments` | List or create staff-service assignments |
| DELETE | `/admin/assignments/:u/:s` | Remove a staff-service assignment |
| GET | `/admin/reports?from=&to=` | Retrieve date-range reports |

The hospital and service endpoints support search using the `q` query parameter. Services also support filtering by `hospital_id`.

Protected endpoints require the following header:

```http
Authorization: Bearer <JWT>
```

API errors use a consistent JSON response format:

```json
{
  "message": "Error description"
}
```

## 🗄️ Database Design

The relational database consists of six primary tables:

- `users` — patient, staff, and admin accounts
- `hospitals` — hospital details and availability
- `services` — service counters, token limits, and average service durations
- `staff_assignments` — staff-to-service mapping
- `appointments` — online bookings, walk-ins, tokens, and current status and queue timestamps
- `notifications` — in-app messages and read status

## 📊 Administrative Analytics

The reporting module provides:

- Total patients, staff, hospitals, and services
- Appointment volume by hospital and service
- Served, skipped, absent, and cancelled token counts
- Walk-in patient counts
- Average walk-in waiting time
- Average completed service duration

These metrics help hospital administrators understand operational performance and patient flow.

## 📝 Development Notes

- Queue data is refreshed through API polling approximately every 4–5 seconds; this mechanism can also be used by an Android client.
- Appointment dates follow the server's timezone. Set `TZ=Asia/Kolkata` in the backend environment when starting the server for an India-based deployment.
- For development only, recreate the database schema by running the following commands from the `server/` directory:

  ```bash
  npm run migrate:reset
  npm run seed:admin
  # Optional: reload the hospital and service sample data
  npm run import:excel
  ```

  **Warning:** The reset command deletes existing database records, including users, appointments, and hospital data. Never run it against a production database.

## 🔮 Future Enhancements

- Machine learning-based waiting-time prediction using historical queue data
- Push notifications and SMS reminders
- WebSocket-based real-time queue updates
- Native mobile application integration
- Multi-counter scheduling and service capacity optimization
- Automated testing and production deployment workflows

## 🎯 Project Objective

SmartQueue demonstrates how full-stack development, relational database design, secure REST APIs, concurrency control, and queue-management algorithms can be combined to address a practical healthcare operations challenge: making patient queues more organized, transparent, and efficient.

---

**SmartQueue | Simplifying hospital queues, one token at a time.**
