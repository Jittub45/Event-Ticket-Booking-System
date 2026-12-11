import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateBookings20261211000002 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE bookings (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        event_id INT NOT NULL,
        tickets INT UNSIGNED NOT NULL,
        total_price DECIMAL(20,2) NOT NULL,
        booked_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        status ENUM('confirmed', 'cancelled') NOT NULL DEFAULT 'confirmed',
        KEY IDX_bookings_user_id (user_id),
        KEY IDX_bookings_event_id (event_id),
        CONSTRAINT FK_bookings_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
        CONSTRAINT FK_bookings_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE RESTRICT
      ) ENGINE=InnoDB
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE bookings');
  }
}
