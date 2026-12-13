import { DataSource } from 'typeorm';

/** Removes only unbooked, disposable PLAY- events. Baseline events and bookings remain untouched. */
export async function resetPublicDemoEvents(dataSource: DataSource, apply = false): Promise<number> {
  if (process.env.PUBLIC_DEMO_ADMIN_ENABLED !== 'true')
    throw new Error('Public demo reset is disabled in this environment.');
  return dataSource.transaction(async (manager) => {
    const candidates: Array<{ id: number }> = await manager.query(
      "SELECT id FROM events WHERE event_code LIKE 'PLAY-%' ORDER BY id FOR UPDATE",
    );
    let eligible = 0;
    for (const { id } of candidates) {
      const bookings: Array<{ count: string }> = await manager.query(
        'SELECT COUNT(*) AS count FROM bookings WHERE event_id = ?', [id],
      );
      if (Number(bookings[0].count) > 0) continue;
      eligible += 1;
      if (apply) await manager.query('DELETE FROM events WHERE id = ?', [id]);
    }
    return eligible;
  });
}
