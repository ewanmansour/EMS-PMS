# Employee Management System (EMS) - Enterprise Full Stack Portal

A production-ready, high-security Employee Management System built using Clean Architecture principles, secure JWT cookie-based session management, real-time alerts via Socket.IO, automatic monthly payroll processors with PDF slip creation, and advanced operational search dashboards.

---

## 🛠️ Technology Stack

### Frontend
* **Core & Routing**: React 18, Vite, TypeScript, React Router Dom
* **State & Form Handling**: TanStack Query (React Query) v5, React Hook Form, Zod Validation
* **Design & Animations**: Tailwind CSS, Framer Motion, Lucide Icons
* **Charts & Analytics**: Recharts
* **Notifications**: React Hot Toast & Socket.IO client-side event sync

### Backend
* **Core Server**: Node.js, Express, TypeScript
* **Database & ORM**: PostgreSQL, Prisma ORM
* **Security & Auth**: JWT (secure HttpOnly Cookie-backed access/refresh rotation), bcrypt, Helmet, CORS, Express Rate Limiter
* **Utilities**: Multer (file uploads), Nodemailer (HTML verification/reset emails), PDFKit (dynamic salary slip PDFs), XLSX (Excel exports)

---

## 📂 Project Architecture

We follow **Clean Architecture** and **SOLID** principles to decouple business logic from web frameworks, ORMs, and presentation layers.

```
client/               # React + Vite client application
server/               # Express backend application
    src/
        controllers/  # Parses requests, validates input using Zod, triggers services
        services/     # Core domain business rules (Transactional workflows, payroll, leaves)
        repositories/ # Data access abstraction layer (isolates Prisma)
        middleware/   # Authentication, RBAC, central error handlers, upload helpers
        routes/       # API router endpoints
        prisma/       # Database Schema definitions, migrations, seed scripts
        utils/        # Mailer configurations, JWT handlers, PDF drawers
        sockets/      # Real-time WebSocket handlers
        types/        # TypeScript custom definitions
```

---

## 🔐 Role-Based Access Control (RBAC)

The system automatically initializes 4 distinct roles and maps their permissions during database seeding:

1. **Super Admin**: Wildcard `all:all` bypass. Can modify company configurations, view global audit logs, manage departments/employees, and disburse payroll.
2. **HR Manager**: Full access to employee profiles, department manager assignments, leave validation, payroll generation, and report downloads.
3. **Manager**: Can clock shift history, view team directory details, and approve/reject leave requests submitted by direct reports.
4. **Employee**: Can view personal profiles, upload files (CV, contracts), clock in/out shifts, request leaves, and download monthly pay slips.

---

## ⚙️ Local Development Installation

### Prerequisites
* **Node.js** (v18 or newer)
* **PostgreSQL** running locally OR via the provided Docker Compose container

### 1. Database & Docker setup (Easiest)
Spin up PostgreSQL and PGAdmin instantly using:
```bash
docker-compose up -d ems-db
```
*(The database will listen on `localhost:5432` with username `postgres` and password `postgres`)*.

### 2. Backend Setup
1. Open a terminal and enter the `server/` directory:
   ```bash
   cd server
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Verify connection credentials inside `server/.env`:
   ```env
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/ems_db?schema=public"
   ```
4. Run database migrations:
   ```bash
   npx prisma migrate dev --name init --schema=src/prisma/schema.prisma
   ```
5. Seed the database with default roles, permissions, and the Super Admin user:
   ```bash
   npm run prisma:seed
   ```
   *Seeded admin credentials: **admin@ems.company.com** / **AdminPassword123!***
6. Launch the server in development mode:
   ```bash
   npm run dev
   ```
   *(Backend listening on `http://localhost:5000`)*

### 3. Frontend Setup
1. Open a new terminal and enter the `client/` directory:
   ```bash
   cd client
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development bundler:
   ```bash
   npm run dev
   ```
   *(Vite starts on `http://localhost:5173` and proxies API/socket paths automatically)*

---

## 🐳 Running the Entire Application via Docker

You can spin up PostgreSQL, the Node backend, and the Nginx-served static React frontend using a single command:

```bash
docker-compose up --build -d
```
Once the containers are built and running:
* Access the app at **`http://localhost:8080`**
* Run the initial database migration inside the active backend container:
  ```bash
  docker exec -it ems-server npx prisma migrate dev --name init --schema=dist/prisma/schema.prisma
  ```
* Seed the database inside the container:
  ```bash
  docker exec -it ems-server npm run prisma:seed
  ```

---

## 📡 Key REST API Routes

### Authentication (`/api/auth`)
* `POST /login` - Sign in. Sets `HttpOnly` refresh token cookie.
* `POST /refresh` - Rotate tokens.
* `POST /logout` - Clear cookies.
* `POST /forgot-password` - Request verification reset email.
* `POST /reset-password` - Update password using token.
* `GET /verify-email` - Activate new account.

### Attendance (`/api/attendance`)
* `POST /check-in` - Record check-in timestamp & IP.
* `POST /check-out` - Record checkout, working hours, and overtime.
* `GET /my-status` - Retrieve active day status.
* `GET /` - List logs (paginated & filtered).

### Leaves (`/api/leaves`)
* `POST /request` - Submit leave request.
* `POST /:id/decide-manager` - Direct manager approval decision.
* `POST /:id/decide-hr` - HR final approval decision.

### Payroll (`/api/payroll`)
* `POST /generate` - Automatically compute month payroll.
* `PUT /:id` - Add bonuses/deductions or mark disbursed.
* `GET /:id/slip` - Stream PDF pay slip.

### Reports (`/api/reports`)
* `GET /employees` - Export Excel, CSV, or PDF employee report.
* `GET /attendance` - Export attendance sheets.
* `GET /payroll` - Export payroll summaries.
