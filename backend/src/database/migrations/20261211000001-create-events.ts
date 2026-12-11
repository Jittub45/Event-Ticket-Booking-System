import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateEvents20261211000001 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE events (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        event_code VARCHAR(64) NOT NULL,
        name VARCHAR(255) NOT NULL,
        venue VARCHAR(255) NOT NULL,
        category VARCHAR(100) NOT NULL,
        starts_at DATETIME(3) NOT NULL,
        ticket_price DECIMAL(10,2) NOT NULL,
        available_seats INT UNSIGNED NOT NULL,
        UNIQUE KEY UQ_events_event_code (event_code),
        KEY IDX_events_starts_at (starts_at)
      ) ENGINE=InnoDB
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE events');
  }
}
