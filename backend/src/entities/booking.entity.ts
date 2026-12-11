import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Event } from './event.entity';
import { User } from './user.entity';

export type BookingStatus = 'confirmed' | 'cancelled';

@Entity('bookings')
export class Booking {
  @PrimaryGeneratedColumn()
  id!: number;

  @Index('IDX_bookings_user_id')
  @Column({ name: 'user_id', type: 'int' })
  userId!: number;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'FK_bookings_user' })
  user!: User;

  @Index('IDX_bookings_event_id')
  @Column({ name: 'event_id', type: 'int' })
  eventId!: number;

  @ManyToOne(() => Event, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'event_id', foreignKeyConstraintName: 'FK_bookings_event' })
  event!: Event;

  @Column({ type: 'int', unsigned: true })
  tickets!: number;

  @Column({ name: 'total_price', type: 'decimal', precision: 20, scale: 2 })
  totalPrice!: string;

  @CreateDateColumn({ name: 'booked_at', type: 'datetime', precision: 3 })
  bookedAt!: Date;

  @Column({ type: 'enum', enum: ['confirmed', 'cancelled'], default: 'confirmed' })
  status!: BookingStatus;
}
