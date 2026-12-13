import bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';
import { Event } from '../entities/event.entity';
import { User } from '../entities/user.entity';
import { PUBLIC_DEMO_ADMIN_EMAIL, PUBLIC_DEMO_ADMIN_PASSWORD } from '../middleware/public-demo-admin';

const fictionalEvents = [
  { eventCode: 'DEMO-JAZZ', name: 'Harbor Jazz Night', venue: 'River Hall', category: 'Music', daysAhead: 30, ticketPrice: '35.00', availableSeats: 120 },
  { eventCode: 'DEMO-THEATRE', name: 'The Lantern Stage', venue: 'Civic Theatre', category: 'Theatre', daysAhead: 45, ticketPrice: '22.50', availableSeats: 80 },
  { eventCode: 'DEMO-TECH', name: 'Design Futures Forum', venue: 'Innovation Centre', category: 'Technology', daysAhead: 60, ticketPrice: '18.00', availableSeats: 150 },
  { eventCode: 'DEMO-FOOD', name: 'Riverside Food Festival', venue: 'Harbor Square', category: 'Food', daysAhead: 75, ticketPrice: '12.00', availableSeats: 200 },
  { eventCode: 'DEMO-FILM', name: 'Starlight Film Evening', venue: 'Garden Cinema', category: 'Film', daysAhead: 90, ticketPrice: '15.00', availableSeats: 100 },
] as const;

export async function seedDemo(dataSource: DataSource, adminEmail: string, adminPassword: string): Promise<void> {
  if (!adminEmail || !adminPassword || adminPassword.length < 12) {
    throw new Error('Demo seed requires a dedicated admin email and password of at least 12 characters.');
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);
  await dataSource.transaction(async (manager) => {
    const existingAdmin = await manager.findOne(User, { where: { email: adminEmail } });
    if (existingAdmin && existingAdmin.role !== 'admin') {
      throw new Error('Demo admin email belongs to a non-admin account.');
    }
    if (!existingAdmin) {
      await manager.save(User, manager.create(User, {
        name: 'Demo Administrator', email: adminEmail, passwordHash, role: 'admin',
      }));
    }

    for (const item of fictionalEvents) {
      if (await manager.findOneBy(Event, { eventCode: item.eventCode })) continue;
      await manager.save(Event, manager.create(Event, {
        eventCode: item.eventCode,
        name: item.name,
        venue: item.venue,
        category: item.category,
        startsAt: new Date(Date.now() + item.daysAhead * 86_400_000),
        ticketPrice: item.ticketPrice,
        availableSeats: item.availableSeats,
      }));
    }
  });
}

export async function seedPublicDemoAdmin(dataSource: DataSource): Promise<void> {
  const users = dataSource.getRepository(User);
  const existing = await users.findOneBy({ email: PUBLIC_DEMO_ADMIN_EMAIL });
  if (existing) {
    if (existing.role !== 'admin') throw new Error('Public demo email belongs to a non-admin account.');
    return;
  }
  const passwordHash = await bcrypt.hash(PUBLIC_DEMO_ADMIN_PASSWORD, 12);
  await users.save(users.create({
    name: 'Public Demo Administrator', email: PUBLIC_DEMO_ADMIN_EMAIL, passwordHash, role: 'admin',
  }));
}
