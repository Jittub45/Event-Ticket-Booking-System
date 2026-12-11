import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { User } from '../entities/user.entity';
import { CreateUsers20261211000000 } from './migrations/20261211000000-create-users';
import { Event } from '../entities/event.entity';
import { CreateEvents20261211000001 } from './migrations/20261211000001-create-events';
import { Booking } from '../entities/booking.entity';
import { CreateBookings20261211000002 } from './migrations/20261211000002-create-bookings';

export const dataSource = new DataSource({
  type: 'mysql',
  timezone: 'Z',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 3306),
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  entities: [User, Event, Booking],
  migrations: [CreateUsers20261211000000, CreateEvents20261211000001, CreateBookings20261211000002],
  synchronize: false,
});
