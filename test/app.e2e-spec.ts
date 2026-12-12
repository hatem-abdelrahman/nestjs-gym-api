import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { Role } from '@prisma/client';

describe('Gym Booking API (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  let adminToken: string;
  let trainerToken: string;
  let client1Token: string;
  let client2Token: string;

  let trainerId: string;
  let client1Id: string;
  let client2Id: string;

  let gymClassId: string;
  let bookingId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );
    await app.init();
    prisma = app.get(PrismaService);

    // Clean database
    await prisma.booking.deleteMany();
    await prisma.gymClass.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    // Clean database after tests
    await prisma.booking.deleteMany();
    await prisma.gymClass.deleteMany();
    await prisma.user.deleteMany();
    await app.close();
  });

  describe('Auth / Signup', () => {
    it('should register an Admin', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/signup')
        .send({
          email: 'admin@gym.com',
          password: 'password123',
          firstName: 'Admin',
          lastName: 'User',
          role: Role.ADMIN,
        })
        .expect(201);

      expect(response.body.access_token).toBeDefined();
      adminToken = response.body.access_token;
    });

    it('should register a Trainer', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/signup')
        .send({
          email: 'trainer@gym.com',
          password: 'password123',
          firstName: 'Trainer',
          lastName: 'One',
          role: Role.TRAINER,
        })
        .expect(201);

      expect(response.body.access_token).toBeDefined();
      trainerToken = response.body.access_token;
    });

    it('should register Client 1', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/signup')
        .send({
          email: 'client1@gym.com',
          password: 'password123',
          firstName: 'Client',
          lastName: 'One',
          role: Role.CLIENT,
        })
        .expect(201);

      expect(response.body.access_token).toBeDefined();
      client1Token = response.body.access_token;
    });

    it('should register Client 2', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/signup')
        .send({
          email: 'client2@gym.com',
          password: 'password123',
          firstName: 'Client',
          lastName: 'Two',
          role: Role.CLIENT,
        })
        .expect(201);

      expect(response.body.access_token).toBeDefined();
      client2Token = response.body.access_token;
    });

    it('should not register with duplicate email', async () => {
      await request(app.getHttpServer())
        .post('/auth/signup')
        .send({
          email: 'client1@gym.com',
          password: 'password123',
        })
        .expect(403);
    });
  });

  describe('Auth / Login & Profiles', () => {
    it('should log in existing user and return a token', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'client1@gym.com',
          password: 'password123',
        })
        .expect(200);

      expect(response.body.access_token).toBeDefined();
    });

    it('should reject incorrect password', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'client1@gym.com',
          password: 'wrongpassword',
        })
        .expect(403);
    });

    it('should fetch own user profile', async () => {
      const response = await request(app.getHttpServer())
        .get('/users/me')
        .set('Authorization', `Bearer ${client1Token}`)
        .expect(200);

      expect(response.body.email).toBe('client1@gym.com');
      expect(response.body.hash).toBeUndefined(); // Verify hash is excluded
      client1Id = response.body.id;
    });

    it('should update own user profile', async () => {
      const response = await request(app.getHttpServer())
        .patch('/users')
        .set('Authorization', `Bearer ${client1Token}`)
        .send({
          firstName: 'Client-Updated',
        })
        .expect(200);

      expect(response.body.firstName).toBe('Client-Updated');
    });

    it('should fetch trainer and admin IDs for subsequent tests', async () => {
      const trainerProfile = await prisma.user.findUnique({
        where: { email: 'trainer@gym.com' },
      });
      const client2Profile = await prisma.user.findUnique({
        where: { email: 'client2@gym.com' },
      });
      trainerId = trainerProfile!.id;
      client2Id = client2Profile!.id;
    });
  });

  describe('GymClass CRUD', () => {
    it('should allow Admin to create a class', async () => {
      const startTime = new Date(Date.now() + 3600000).toISOString(); // 1 hour from now
      const endTime = new Date(Date.now() + 7200000).toISOString(); // 2 hours from now

      const response = await request(app.getHttpServer())
        .post('/gym-classes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Spinning Class',
          description: 'High intensity cardio',
          trainerId: trainerId,
          startTime,
          endTime,
          capacity: 1, // set capacity to 1 for overbooking test
        })
        .expect(201);

      expect(response.body.id).toBeDefined();
      expect(response.body.name).toBe('Spinning Class');
      gymClassId = response.body.id;
    });

    it('should deny Client from creating a class', async () => {
      await request(app.getHttpServer())
        .post('/gym-classes')
        .set('Authorization', `Bearer ${client1Token}`)
        .send({
          name: 'Illegal Class',
          trainerId,
          startTime: new Date().toISOString(),
          endTime: new Date().toISOString(),
          capacity: 5,
        })
        .expect(403);
    });

    it('should allow anyone to view all classes', async () => {
      const response = await request(app.getHttpServer())
        .get('/gym-classes')
        .set('Authorization', `Bearer ${client1Token}`)
        .expect(200);

      expect(response.body.length).toBe(1);
      expect(response.body[0].name).toBe('Spinning Class');
    });

    it('should allow Trainer of class to update details', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/gym-classes/${gymClassId}`)
        .set('Authorization', `Bearer ${trainerToken}`)
        .send({
          description: 'Updated description by Trainer',
        })
        .expect(200);

      expect(response.body.description).toBe('Updated description by Trainer');
    });

    it('should deny Trainer from updating class they do not teach', async () => {
      // Create another trainer
      const anotherTrainerRes = await request(app.getHttpServer())
        .post('/auth/signup')
        .send({
          email: 'trainer2@gym.com',
          password: 'password123',
          role: Role.TRAINER,
        });
      const trainer2Token = anotherTrainerRes.body.access_token;

      await request(app.getHttpServer())
        .patch(`/gym-classes/${gymClassId}`)
        .set('Authorization', `Bearer ${trainer2Token}`)
        .send({
          description: 'Steal class description',
        })
        .expect(403);
    });
  });

  describe('Booking Operations', () => {
    it('should allow Client 1 to book class', async () => {
      const response = await request(app.getHttpServer())
        .post('/bookings')
        .set('Authorization', `Bearer ${client1Token}`)
        .send({
          classId: gymClassId,
        })
        .expect(201);

      expect(response.body.id).toBeDefined();
      expect(response.body.classId).toBe(gymClassId);
      expect(response.body.userId).toBe(client1Id);
      expect(response.body.status).toBe('CONFIRMED');
      bookingId = response.body.id;
    });

    it('should reject duplicate booking from same user', async () => {
      await request(app.getHttpServer())
        .post('/bookings')
        .set('Authorization', `Bearer ${client1Token}`)
        .send({
          classId: gymClassId,
        })
        .expect(400);
    });

    it('should reject Client 2 booking because class is full (capacity 1)', async () => {
      await request(app.getHttpServer())
        .post('/bookings')
        .set('Authorization', `Bearer ${client2Token}`)
        .send({
          classId: gymClassId,
        })
        .expect(400);
    });

    it('should allow Client 1 to cancel booking', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${client1Token}`)
        .expect(200);

      expect(response.body.status).toBe('CANCELLED');
    });

    it('should allow Client 2 to book class now that a spot opened up', async () => {
      const response = await request(app.getHttpServer())
        .post('/bookings')
        .set('Authorization', `Bearer ${client2Token}`)
        .send({
          classId: gymClassId,
        })
        .expect(201);

      expect(response.body.userId).toBe(client2Id);
      expect(response.body.status).toBe('CONFIRMED');
    });

    it('should allow Trainer to view bookings of their class', async () => {
      const response = await request(app.getHttpServer())
        .get('/bookings')
        .set('Authorization', `Bearer ${trainerToken}`)
        .expect(200);

      expect(response.body.length).toBe(2);
      const confirmedBooking = response.body.find(
        (b: any) => b.status === 'CONFIRMED',
      );
      expect(confirmedBooking).toBeDefined();
      expect(confirmedBooking.classId).toBe(gymClassId);
      expect(confirmedBooking.userId).toBe(client2Id);
    });
  });
});
