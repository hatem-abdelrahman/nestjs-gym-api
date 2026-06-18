# NestJS Gym Booking API - Implementation Plan

This document outlines the architecture, database schema, endpoints, and verification strategy for building the NestJS Gym Booking API.

---

## User Review Required

> [!IMPORTANT]
> - **Database Setup**: We will use Docker Compose to run a local PostgreSQL instance on port `5432` for local development. Let us know if you prefer a different port or database environment.
> - **Authentication Roles**: We propose three roles: `ADMIN`, `TRAINER`, and `CLIENT`.
>   - `ADMIN`: Full CRUD on all resources.
>   - `TRAINER`: Can see classes assigned to them and manage their details.
>   - `CLIENT`: Can browse available classes and manage their own bookings.
> - **Class Capacity Handling**: To prevent overbooking under high concurrency, we will implement checking and booking creation inside a database transaction with a count query, or a check-and-increment mechanism.

---

## Open Questions

> [!NOTE]
> None at the moment. If you have specific preferences regarding JWT expiration time or initial seed data, please let us know.

---

## Proposed Changes

We will build the application inside the workspace folder `d:\Gym Booking API` using a modular architecture.

```mermaid
graph TD
    AppModule --> AuthModule
    AppModule --> UserModule
    AppModule --> GymClassModule
    AppModule --> BookingModule
    AppModule --> PrismaModule

    AuthModule --> PrismaModule
    UserModule --> PrismaModule
    GymClassModule --> PrismaModule
    BookingModule --> PrismaModule
```

### Database Schema (Prisma)

We will configure Prisma with the following models in `prisma/schema.prisma`:

```prisma
enum Role {
  ADMIN
  TRAINER
  CLIENT
}

enum BookingStatus {
  PENDING
  CONFIRMED
  CANCELLED
}

model User {
  id        String    @id @default(uuid())
  email     String    @unique
  hash      String
  firstName String?
  lastName  String?
  role      Role      @default(CLIENT)
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt

  classes   GymClass[] @relation("TrainerClasses")
  bookings  Booking[]

  @@map("users")
}

model GymClass {
  id          String    @id @default(uuid())
  name        String
  description String?
  trainerId   String
  trainer     User      @relation("TrainerClasses", fields: [trainerId], references: [id])
  startTime   DateTime
  endTime     DateTime
  capacity    Int
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  bookings    Booking[]

  @@map("gym_classes")
}

model Booking {
  id        String        @id @default(uuid())
  userId    String
  user      User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  classId   String
  class     GymClass      @relation(fields: [classId], references: [id], onDelete: Cascade)
  status    BookingStatus @default(CONFIRMED)
  createdAt DateTime      @default(now())
  updatedAt DateTime      @updatedAt

  @@unique([userId, classId])
  @@map("bookings")
}
```

---

### Component Modules

#### [NEW] [docker-compose.yml](file:///d:/Gym%20Booking%20API/docker-compose.yml)
Define a service for PostgreSQL to run locally.

#### [NEW] [prisma/schema.prisma](file:///d:/Gym%20Booking%20API/prisma/schema.prisma)
The Prisma schemas and connection settings.

#### [NEW] [src/prisma/prisma.service.ts](file:///d:/Gym%20Booking%20API/src/prisma/prisma.service.ts)
A global Prisma service to handle database connections.

#### [NEW] [src/auth/*](file:///d:/Gym%20Booking%20API/src/auth/)
Module containing:
- `auth.controller.ts`: Signup, Login endpoints.
- `auth.service.ts`: JWT token generation and credential verification (using `bcryptjs` for password hashing).
- `dto/`: `SignupDto`, `LoginDto` with `class-validator` rules.
- `strategy/jwt.strategy.ts`: Passport strategy to validate JWT.
- `guard/jwt.guard.ts` & `guard/roles.guard.ts`: Access control guards.
- `decorator/get-user.decorator.ts`: Custom decorator to retrieve current user from Request.
- `decorator/roles.decorator.ts`: Custom decorator to define required roles for route endpoints.

#### [NEW] [src/user/*](file:///d:/Gym%20Booking%20API/src/user/)
Module containing:
- `user.controller.ts`: Endpoint `/users/me` to get current profile and update user info.
- `user.service.ts`: User retrieval and profile updates.

#### [NEW] [src/gym-class/*](file:///d:/Gym%20Booking%20API/src/gym-class/)
Module containing:
- `gym-class.controller.ts`:
  - `POST /gym-classes`: Create gym class (Admin only).
  - `GET /gym-classes`: Get list of classes (accessible to all authenticated users). Supports filtering by dates and trainer.
  - `GET /gym-classes/:id`: Get a specific class details.
  - `PATCH /gym-classes/:id`: Update gym class details (Admin / Trainer of class).
  - `DELETE /gym-classes/:id`: Delete gym class (Admin only).
- `gym-class.service.ts`: CRUD logic with validation.

#### [NEW] [src/booking/*](file:///d:/Gym%20Booking%20API/src/booking/)
Module containing:
- `booking.controller.ts`:
  - `POST /bookings`: Book a class (Client only, or Admin).
  - `GET /bookings`: Retrieve list of bookings (Clients see only theirs, Trainers see theirs, Admins see all).
  - `GET /bookings/:id`: Retrieve a specific booking details.
  - `PATCH /bookings/:id/cancel`: Cancel a booking (Client of the booking, or Admin).
- `booking.service.ts`: Implements transaction-safe bookings where we check class capacity and existing bookings before inserting.

---

## Verification Plan

### Automated Tests
We will write and run end-to-end integration tests using Jest:
- `test/auth.e2e-spec.ts`: Signup/login validations, duplicate emails, invalid login.
- `test/gym-class.e2e-spec.ts`: Class scheduling creation constraints, role guards check, validation on time ranges (endTime > startTime).
- `test/booking.e2e-spec.ts`: Class capacity enforcement, double booking prevention, cancellation flow.

Run e2e tests using:
```bash
npm run test:e2e
```

### Manual Verification
- We will start the development server using:
  ```bash
  npm run start:dev
  ```
- We will construct manual test scripts or run curl/Postman requests to hit all endpoints and verify expected responses, JWT validation, and RBAC enforcement.
