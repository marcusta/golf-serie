import { Migration } from "./base";

export class AddTeamDropWorstCountMigration extends Migration {
  version = 63;
  description =
    "Add team_drop_worst_count to competitions (worst player rounds left out of the team result)";

  async up(): Promise<void> {
    if (!(await this.columnExists("competitions", "team_drop_worst_count"))) {
      await this.execute(`
        ALTER TABLE competitions
        ADD COLUMN team_drop_worst_count INTEGER NOT NULL DEFAULT 0
      `);
    }
  }

  async down(): Promise<void> {
    // No rollback for additive SQLite schema changes
  }
}
