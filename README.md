# Gym Booking API

A modular, type-safe RESTful API built with **NestJS**, **TypeScript**, **PostgreSQL**, and **Prisma ORM**. This system provides class scheduling, trainer assignments, and client booking management with robust role-based access control and concurrency protections.

---

## Key Features

- **Modular Architecture**: Built using NestJS modules, controllers, and services to enforce clean separation of concerns and maintainability.
- **Role-Based Access Control (RBAC)**: Custom decorators and guards enforce permissions across three distinct user roles:
  - **Admin**: Full access to manage users, trainers, classes, and override client bookings.
  - **Trainer**: Can view their schedule and modify/update classes assigned to them.
  - **Client**: Can browse upcoming classes, manage their profile, and book/cancel slots.
- **Database Concurrency Controls**: Implements database-level transaction row-locking (`SELECT ... FOR UPDATE`) to prevent race conditions and overbooking when multiple clients attempt to book the last slot in a class simultaneously.
- **Automated Data Validation**: Global validation pipes strip un-whitelisted properties and automatically parse types using `class-validator` and `class-transformer`.
- **Stateless Authentication**: Secured using password hashing (`bcryptjs`) and signed token verification via Passport JWT strategy.
- **Interactive API Docs (Swagger)**: Auto-generated OpenAPI documentation with Bearer JWT support available at `/docs`.
- **Production Hardening**: Configured with `helmet` security headers, CORS, global rate limiting (`@nestjs/throttler`), a global Prisma exception filter, and a `/health` endpoint.

---

## Technology Stack

- **Backend Framework**: NestJS (v11)
- **Language**: TypeScript
- **Database**: PostgreSQL (relational DB)
- **ORM**: Prisma Client (v6)
- **Authentication**: Passport.js (`passport-jwt`)
- **Cryptography**: `bcryptjs`
- **Infrastructure**: Docker & Docker Compose
- **Testing**: Jest & Supertest (E2E Integration Testing)

---

## Database Schema (Prisma)

The application utilizes three main relational models:

```mermaid
erDiagram
    users ||--o{ gym_classes : "trains (TrainerClasses)"
    users ||--o{ bookings : "makes"
    gym_classes ||--o{ bookings : "has"

    users {
        string id PK
        string email UK
        string hash
        string firstName
        string lastName
        Role role
        datetime createdAt
        datetime updatedAt
    }

    gym_classes {
        string id PK
        string name
        string description
        string trainerId FK
        datetime startTime
        datetime endTime
        int capacity
        datetime createdAt
        datetime updatedAt
    }

    bookings {
        string id PK
        string userId FK
        string classId FK
        BookingStatus status
        datetime createdAt
        datetime updatedAt
    }
```

---

## API Endpoint Reference

### Authentication (`/auth`)

| Method | Endpoint       | Access | Description                                |
| :----- | :------------- | :----- | :----------------------------------------- |
| `POST` | `/auth/signup` | Public | Register a new User (Defaults to `CLIENT`) |
| `POST` | `/auth/login`  | Public | Log in user and receive a JWT Bearer Token |

### User Profiles (`/users`)

| Method  | Endpoint    | Access        | Description                     |
| :------ | :---------- | :------------ | :------------------------------ |
| `GET`   | `/users/me` | Authenticated | Retrieve logged-in user profile |
| `PATCH` | `/users`    | Authenticated | Update user profile fields      |

### Gym Classes (`/gym-classes`)

| Method   | Endpoint           | Access                       | Description                                             |
| :------- | :----------------- | :--------------------------- | :------------------------------------------------------ |
| `POST`   | `/gym-classes`     | `ADMIN`                      | Create a new class schedule                             |
| `GET`    | `/gym-classes`     | Authenticated                | List all classes (with start/end/trainer query filters) |
| `GET`    | `/gym-classes/:id` | Authenticated                | Get detailed class data by ID                           |
| `PATCH`  | `/gym-classes/:id` | `ADMIN` / assigned `TRAINER` | Update class parameters (name, capacity, timings, etc.) |
| `DELETE` | `/gym-classes/:id` | `ADMIN`                      | Delete a gym class                                      |

### Bookings (`/bookings`)

| Method  | Endpoint               | Access             | Description                                                                    |
| :------ | :--------------------- | :----------------- | :----------------------------------------------------------------------------- |
| `POST`  | `/bookings`            | `CLIENT` / `ADMIN` | Book a gym class (Admins can book on behalf of clients)                        |
| `GET`   | `/bookings`            | Authenticated      | Get all bookings (Clients see own; Trainers see their classes; Admins see all) |
| `GET`   | `/bookings/:id`        | Authenticated      | View specific booking details                                                  |
| `PATCH` | `/bookings/:id/cancel` | `CLIENT` / `ADMIN` | Cancel a booking before the class starts                                       |

---

## Postman Testing

A fully pre-configured Postman Collection is available in the root directory: **`gym_booking_api.postman_collection.json`**

### Features:

- **Base URL variable** (`http://localhost:3000`).
- **Automated JWT Extraction**: When you run the `Signup` or `Login` requests, a post-response test script automatically extracts the JWT and saves it as a collection variable `accessToken`. All subsequent requests automatically use this token inside their Authorization headers.

---

## Getting Started

### 1. Prerequisites

Ensure you have **Node.js** and **Docker Desktop** installed and running on your system.

### 2. Environment & PostgreSQL Container

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Start the PostgreSQL instance in the background (for local dev):

```bash
docker compose up -d postgres
```

_(Or run the full containerized stack—API + PostgreSQL—with `docker compose up -d --build`.)_

_(This maps PostgreSQL to port `5433` as defined in your local configurations)._

### 3. Install Dependencies

```bash
npm install
```

### 4. Run Migrations & Generate Prisma Client

Apply the schema layout to your database:

```bash
npx prisma migrate dev
```

### 5. Start the Server

Start NestJS in watch mode for development:

```bash
npm run start:dev
```

The API is now running at `http://localhost:3000`, and interactive Swagger documentation is available at `http://localhost:3000/docs`!

---

## Testing

Run E2E integration tests to verify database constraints, authentication guards, role checking, and booking capacity validation:

```bash
# E2E Tests
npm run test:e2e
```

_(Note: If script execution is disabled on your Windows PowerShell, prefix your terminal script runs with `.cmd` (e.g., `npm.cmd run test:e2e`))._
