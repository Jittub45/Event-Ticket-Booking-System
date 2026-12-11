import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('events')
export class Event {
  @PrimaryGeneratedColumn()
  id!: number;

  @Index('UQ_events_event_code', { unique: true })
  @Column({ name: 'event_code', type: 'varchar', length: 64 })
  eventCode!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 255 })
  venue!: string;

  @Column({ type: 'varchar', length: 100 })
  category!: string;

  @Index('IDX_events_starts_at')
  @Column({ name: 'starts_at', type: 'datetime', precision: 3 })
  startsAt!: Date;

  @Column({ name: 'ticket_price', type: 'decimal', precision: 10, scale: 2 })
  ticketPrice!: string;

  @Column({ name: 'available_seats', type: 'int', unsigned: true })
  availableSeats!: number;
}
