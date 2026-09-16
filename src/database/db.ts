import { Database } from "bun:sqlite";
import { InitialSchemaMigration } from "./migrations/001_initial_schema";
import { AddTeeTimeIdMigration } from "./migrations/002_add_tee_time_id";
import { AddParticipantScoreMigration } from "./migrations/003_add_participant_score";
import { AddSeriesMigration } from "./migrations/004_add_series";
import { AddSeriesFieldsMigration } from "./migrations/005_add_series_fields";
import { SeriesTeamsJunctionMigration } from "./migrations/006_series_teams_junction";
import { AddDocumentsMigration } from "./migrations/007_add_documents";
import { AddLandingDocumentToSeriesMigration } from "./migrations/008_add_landing_document_to_series";
import { AddParticipantLockStatusMigration } from "./migrations/009_add_participant_lock_status";
import { AddManualScoresToParticipantsMigration } from "./migrations/010_add_manual_scores_to_participants";
import { AddManualEntryFormatToCompetitions } from "./migrations/011_add_manual_entry_format_to_competitions";
import { AddStartHoleToTeeTimesMigration } from "./migrations/012_add_start_hole_to_tee_times";
import { AddPointsMultiplierToCompetitionsMigration } from "./migrations/013_add_points_multiplier_to_competitions";
import { AddIndoorSupportMigration } from "./migrations/014_add_indoor_support";
import { AddUsersAndSessionsMigration } from "./migrations/015_add_users_and_sessions";
import { AddPlayersMigration } from "./migrations/016_add_players";
import { AddToursAndPointTemplatesMigration } from "./migrations/017_add_tours_and_point_templates";
import { UpdateExistingTablesMigration } from "./migrations/018_update_existing_tables";
import { AddStartModeToCompetitionsMigration } from "./migrations/019_add_start_mode_to_competitions";
import { AddOpenPeriodToCompetitionsMigration } from "./migrations/020_add_open_period_to_competitions";
import { AddTourEnrollmentsMigration } from "./migrations/021_add_tour_enrollments";
import { AddTourAdminsMigration } from "./migrations/022_add_tour_admins";
import { AddTourSettingsMigration } from "./migrations/023_add_tour_settings";
import { AddTourFieldsMigration } from "./migrations/024_add_tour_fields";
import { AddTourDocumentsMigration } from "./migrations/025_add_tour_documents";
import { AddTourPointTemplateMigration } from "./migrations/026_add_tour_point_template";
import { AddTourScoringModeMigration } from "./migrations/027_add_tour_scoring_mode";
import { AddCourseTeesMigration } from "./migrations/028_add_course_tees";
import { AddCompetitionTeeIdMigration } from "./migrations/029_add_competition_tee_id";
import { AddEnrollmentPlayingHandicapMigration } from "./migrations/030_add_enrollment_playing_handicap";
import { AddTourCategoriesMigration } from "./migrations/031_add_tour_categories";
import { AddEnrollmentCategoryMigration } from "./migrations/032_add_enrollment_category";
import { AddCourseTeeRatingsMigration } from "./migrations/033_add_course_tee_ratings";
import { AddTourCompetitionRegistrationsMigration } from "./migrations/034_add_tour_competition_registrations";
import { AddCompetitionCategoryTeesMigration } from "./migrations/035_add_competition_category_tees";
import { AddPlayerProfilesMigration } from "./migrations/036_add_player_profiles";
import { AddParticipantHandicapSnapshotMigration } from "./migrations/037_add_participant_handicap_snapshot";
import { AddParticipantDQAndAuditMigration } from "./migrations/038_add_participant_dq_and_audit";
import { AddCompetitionResultsMigration } from "./migrations/039_add_competition_results";
import { MoveStrokeIndexToCoursesMigration } from "./migrations/040_move_stroke_index_to_courses";
import { AddSeriesAdminsMigration } from "./migrations/041_add_series_admins";
import { AddCompetitionOwnershipMigration } from "./migrations/042_add_competition_ownership";
import { AddTourIdToPointTemplatesMigration } from "./migrations/043_add_tour_id_to_point_templates";
import { AddClubsMigration } from "./migrations/044_add_clubs";
import { AddCasualGamesMigration } from "./migrations/045_add_casual_games";
import { AddPlayerGenderFieldsMigration } from "./migrations/046_add_player_gender_fields";
import { AddGameNameMigration } from "./migrations/047_add_game_name";
import { ReplaceHomeCourseWithClubMigration } from "./migrations/048_replace_home_course_with_club";
import { AddParticipantPlayersMigration } from "./migrations/049_add_participant_players";
import { AllowNameOnlyEnrollmentsMigration } from "./migrations/050_allow_name_only_enrollments";
import { AddCompetitionRoundTypeMigration } from "./migrations/051_add_competition_round_type";
import { AddCompetitionSelfOrganizeMigration } from "./migrations/052_add_competition_self_organize";
import { AddCompetitionResultsEnrollmentIdMigration } from "./migrations/053_add_competition_results_enrollment_id";
import { AddTourScoringFormatAndStablefordPointsMigration } from "./migrations/054_add_tour_scoring_format_and_stableford_points";
import { AddCompetitionScoringFormatMigration } from "./migrations/055_add_competition_scoring_format";
import { BackfillUppstartCompetitionHandicapSnapshotsMigration } from "./migrations/056_backfill_uppstart_competition_handicap_snapshots";
import { AddParticipantIsGuestMigration } from "./migrations/057_add_participant_is_guest";
import { AddCompetitionGuestsMigration } from "./migrations/058_add_competition_guests";
import { AddTourDefaultTeeMigration } from "./migrations/059_add_tour_default_tee";
import { AddTourCountingCompetitionsMigration } from "./migrations/060_add_tour_counting_competitions";
import { AddCompetitionHandicapSettingsMigration } from "./migrations/061_add_competition_handicap_settings";
import { AddDopedHandicapMigration } from "./migrations/062_add_doped_handicap";
import { AddTeamDropWorstCountMigration } from "./migrations/063_add_team_drop_worst_count";

export function createDatabase(dbPath?: string): Database {
  // Use environment variable or default path
  const finalPath = dbPath || process.env.DB_PATH || "golf_series.db";
  console.log(`📁 Using database: ${finalPath}`);
  const db = new Database(finalPath);

  // Enable foreign keys
  db.run("PRAGMA foreign_keys = ON");

  return db;
}

export async function initializeDatabase(db: Database): Promise<void> {
  // Create migrations table if it doesn't exist
  db.run(`
    CREATE TABLE IF NOT EXISTS migrations (
      version INTEGER PRIMARY KEY,
      description TEXT NOT NULL,
      applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Get applied migrations
  const appliedMigrations = db
    .query("SELECT version FROM migrations")
    .all() as { version: number }[];
  const appliedVersions = new Set(appliedMigrations.map((m) => m.version));

  // Define migrations in order
  const migrations = [
    new InitialSchemaMigration(db),
    new AddTeeTimeIdMigration(db),
    new AddParticipantScoreMigration(db),
    new AddSeriesMigration(db),
    new AddSeriesFieldsMigration(db),
    new SeriesTeamsJunctionMigration(db),
    new AddDocumentsMigration(db),
    new AddLandingDocumentToSeriesMigration(db),
    new AddParticipantLockStatusMigration(db),
    new AddManualScoresToParticipantsMigration(db),
    new AddManualEntryFormatToCompetitions(db),
    new AddStartHoleToTeeTimesMigration(db),
    new AddPointsMultiplierToCompetitionsMigration(db),
    new AddIndoorSupportMigration(db),
    new AddUsersAndSessionsMigration(db),
    new AddPlayersMigration(db),
    new AddToursAndPointTemplatesMigration(db),
    new UpdateExistingTablesMigration(db),
    new AddStartModeToCompetitionsMigration(db),
    new AddOpenPeriodToCompetitionsMigration(db),
    new AddTourEnrollmentsMigration(db),
    new AddTourAdminsMigration(db),
    new AddTourSettingsMigration(db),
    new AddTourFieldsMigration(db),
    new AddTourDocumentsMigration(db),
    new AddTourPointTemplateMigration(db),
    new AddTourScoringModeMigration(db),
    new AddCourseTeesMigration(db),
    new AddCompetitionTeeIdMigration(db),
    new AddEnrollmentPlayingHandicapMigration(db),
    new AddTourCategoriesMigration(db),
    new AddEnrollmentCategoryMigration(db),
    new AddCourseTeeRatingsMigration(db),
    new AddTourCompetitionRegistrationsMigration(db),
    new AddCompetitionCategoryTeesMigration(db),
    new AddPlayerProfilesMigration(db),
    new AddParticipantHandicapSnapshotMigration(db),
    new AddParticipantDQAndAuditMigration(db),
    new AddCompetitionResultsMigration(db),
    new MoveStrokeIndexToCoursesMigration(db),
    new AddSeriesAdminsMigration(db),
    new AddCompetitionOwnershipMigration(db),
    new AddTourIdToPointTemplatesMigration(db),
    new AddClubsMigration(db),
    new AddCasualGamesMigration(db),
    new AddPlayerGenderFieldsMigration(db),
    new AddGameNameMigration(db),
    new ReplaceHomeCourseWithClubMigration(db),
    new AddParticipantPlayersMigration(db),
    new AllowNameOnlyEnrollmentsMigration(db),
    new AddCompetitionRoundTypeMigration(db),
    new AddCompetitionSelfOrganizeMigration(db),
    new AddCompetitionResultsEnrollmentIdMigration(db),
    new AddTourScoringFormatAndStablefordPointsMigration(db),
    new AddCompetitionScoringFormatMigration(db),
    new BackfillUppstartCompetitionHandicapSnapshotsMigration(db),
    new AddParticipantIsGuestMigration(db),
    new AddCompetitionGuestsMigration(db),
    new AddTourDefaultTeeMigration(db),
    new AddTourCountingCompetitionsMigration(db),
    new AddCompetitionHandicapSettingsMigration(db),
    new AddDopedHandicapMigration(db),
    new AddTeamDropWorstCountMigration(db),
  ];

  // Apply pending migrations
  for (const migration of migrations) {
    if (!appliedVersions.has(migration.version)) {
      await migration.up();
      db.run("INSERT INTO migrations (version, description) VALUES (?, ?)", [
        migration.version,
        migration.description,
      ]);
    }
  }
}

export async function createTestDatabase(): Promise<Database> {
  const db = createDatabase(":memory:");
  await initializeDatabase(db);
  return db;
}
