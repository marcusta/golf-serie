export interface ParsData {
  holes: number[];
  out: number;
  in: number;
  total: number;
}

export interface Club {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface Course {
  id: number;
  name: string;
  club_id?: number;
  club_name?: string; // Joined from clubs table
  pars: ParsData;
  stroke_index?: number[]; // Array of 1-18 representing hole difficulty order
  created_at: string;
  updated_at: string;
}

export interface Series {
  id: number;
  name: string;
  description: string | null;
  banner_image_url: string | null;
  is_public: boolean;
  landing_document_id: number | null;
  owner_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface Team {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

export type CompetitionRoundType = "full_18" | "front_9" | "back_9";

// "whs": course handicap from slope/course rating (default).
// "exact": net = gross - exact handicap index, no rating needed, decimal results.
export type CompetitionHandicapMode = "whs" | "exact";

export interface Competition {
  id: number;
  name: string;
  date: string;
  course_id: number;
  series_id?: number;
  tour_id?: number;
  tee_id?: number;
  owner_id?: number;
  scoring_format?: TourScoringFormat | null;
  manual_entry_format?: "out_in_total" | "total_only";
  points_multiplier: number;
  venue_type: "outdoor" | "indoor";
  handicap_mode: CompetitionHandicapMode;
  handicap_allowance: number;
  start_mode: "scheduled" | "open";
  open_start?: string;
  open_end?: string;
  round_type: CompetitionRoundType;
  self_organize: boolean;
  // Doped handicap side bet. use_doped_handicap adds a doped leaderboard,
  // exclude_from_doped_handicap keeps this round out of the calculation.
  use_doped_handicap: boolean;
  exclude_from_doped_handicap: boolean;
  // Series team result: how many of the worst player rounds in each team are left out of the sum.
  team_drop_worst_count: number;
  created_at: string;
  updated_at: string;
  is_results_final?: boolean;
  results_finalized_at?: string | null;
}

export interface CreateClubDto {
  name: string;
}

export interface UpdateClubDto {
  name?: string;
}

export interface CreateCourseDto {
  name: string;
  club_id?: number;
}

export interface UpdateCourseDto {
  name?: string;
  club_id?: number;
}

export interface CreateSeriesDto {
  name: string;
  description?: string;
  banner_image_url?: string;
  is_public?: boolean;
}

export interface UpdateSeriesDto {
  name?: string;
  description?: string;
  banner_image_url?: string;
  is_public?: boolean;
  landing_document_id?: number;
}

export interface SeriesTeamStanding {
  team_id: number;
  team_name: string;
  total_points: number;
  competitions_played: number;
  position: number;
  competitions: {
    competition_id: number;
    competition_name: string;
    competition_date: string;
    points: number;
    position: number;
  }[];
}

export interface SeriesStandings {
  series: Series;
  team_standings: SeriesTeamStanding[];
  total_competitions: number;
}

export interface CreateTeamDto {
  name: string;
}

export interface UpdateTeamDto {
  name?: string;
}

export interface CreateCompetitionDto {
  name: string;
  date: string;
  course_id: number;
  series_id?: number;
  tour_id?: number;
  tee_id?: number;
  point_template_id?: number;
  scoring_format?: TourScoringFormat | null;
  manual_entry_format?: "out_in_total" | "total_only";
  points_multiplier?: number;
  venue_type?: "outdoor" | "indoor";
  start_mode?: "scheduled" | "open";
  open_start?: string;
  open_end?: string;
  round_type?: CompetitionRoundType;
  self_organize?: boolean;
  handicap_mode?: CompetitionHandicapMode;
  handicap_allowance?: number;
  use_doped_handicap?: boolean;
  exclude_from_doped_handicap?: boolean;
  team_drop_worst_count?: number;
  owner_id?: number;
}

export interface UpdateCompetitionDto {
  name?: string;
  date?: string;
  course_id?: number;
  series_id?: number;
  tour_id?: number;
  tee_id?: number | null;
  point_template_id?: number | null;
  scoring_format?: TourScoringFormat | null;
  manual_entry_format?: "out_in_total" | "total_only";
  points_multiplier?: number;
  venue_type?: "outdoor" | "indoor";
  start_mode?: "scheduled" | "open";
  open_start?: string | null;
  open_end?: string | null;
  round_type?: CompetitionRoundType;
  self_organize?: boolean;
  handicap_mode?: CompetitionHandicapMode;
  handicap_allowance?: number;
  use_doped_handicap?: boolean;
  exclude_from_doped_handicap?: boolean;
  team_drop_worst_count?: number;
}

export interface TeeTime {
  id: number;
  teetime: string;
  competition_id: number;
  start_hole: number;
  hitting_bay?: number;
  created_at: string;
  updated_at: string;
}

export interface TeeTimeWithParticipants {
  id: number;
  teetime: string;
  competition_id: number;
  start_hole: number;
  hitting_bay?: number;
  created_at: string;
  updated_at: string;
  course_name: string;
  pars: ParsData;
  participants: Participant[];
}

export interface Participant {
  id: number;
  tee_order: number;
  team_id: number;
  tee_time_id: number;
  position_name: string;
  player_name: string | null;
  player_id: number | null;
  handicap_index: number | null; // Snapshot of handicap at time of playing
  doped_handicap: number | null; // Frozen doped handicap, null until frozen
  score: number[];
  is_locked: boolean;
  locked_at: string | null;
  manual_score_out: number | null;
  manual_score_in: number | null;
  manual_score_total: number | null;
  // Guest players show on the leaderboard but never earn tour points
  is_guest: boolean;
  // DQ and audit fields
  is_dq: boolean;
  admin_notes: string | null;
  admin_modified_by: number | null;
  admin_modified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateTeeTimeDto {
  teetime: string;
  competition_id: number;
  start_hole?: number; // 1 or 10
  hitting_bay?: number;
}

export interface UpdateTeeTimeDto {
  teetime?: string;
  competition_id?: number;
  start_hole?: number; // 1 or 10
  hitting_bay?: number;
}

export interface CreateParticipantDto {
  tee_order: number;
  team_id: number;
  tee_time_id: number;
  position_name: string;
  player_names?: string;
  player_id?: number;
  is_guest?: boolean;
  handicap_index?: number | null;
}

export interface CompetitionGuest {
  id: number;
  competition_id: number;
  name: string;
  handicap_index: number | null;
  created_at: string;
}

export interface CreateCompetitionGuestDto {
  name: string;
  handicap_index?: number | null;
}

export interface UpdateParticipantDto {
  tee_order?: number;
  team_id?: number;
  tee_time_id?: number;
  position_name?: string;
  player_names?: string;
  handicap_index?: number | null;
  doped_handicap?: number | null;
}

// Admin action DTOs
export interface AdminDQParticipantDto {
  is_dq: boolean;
  admin_notes?: string;
}

export interface AdminUpdateScoreDto {
  score: number[]; // Full 18-hole score array
  admin_notes?: string;
}

export type LeaderboardVariant = "normal" | "doped";

export interface LeaderboardEntry {
  participant: Participant & {
    team_name: string;
    category_id?: number;
    category_name?: string;
  };
  totalShots: number;
  holesPlayed: number;
  relativeToPar: number;
  startTime: string;
  // Net score fields (only present for tours with net/both scoring mode)
  netTotalShots?: number;
  netRelativeToPar?: number;
  courseHandicap?: number;
  // Full 18-hole playing handicap for display; courseHandicap covers active holes only
  playingHandicap18?: number;
  handicapStrokesPerHole?: number[];
  stablefordPoints?: number;
  netStablefordPoints?: number;
  // DNF status (Did Not Finish - competition window closed before completion)
  isDNF?: boolean;
  // Points and position (for tour competitions)
  position?: number;
  points?: number;
  netPosition?: number;
  netPoints?: number;
  isProjected?: boolean; // true = calculated on-the-fly, false = from finalized results
  // Doped variant only: frozen value on the participant (null = not frozen,
  // 0 was used) and the handicap actually used, which equals courseHandicap.
  doped_handicap?: number | null;
  doped_course_handicap?: number;
}

export interface LeaderboardResponse {
  entries: LeaderboardEntry[];
  // Competition info
  competitionId: number;
  scoringMode?: TourScoringMode;
  scoringFormat?: TourScoringFormat;
  isTourCompetition?: boolean;
  isResultsFinal?: boolean;
  variant?: LeaderboardVariant;
  use_doped_handicap?: boolean;
  exclude_from_doped_handicap?: boolean;
  // Tee info (when competition has a default tee assigned)
  tee?: {
    id: number;
    name: string;
    color?: string;
    courseRating: number;
    slopeRating: number;
    strokeIndex?: number[];
  };
  // Category-specific tee assignments (used when categories have different tees)
  categoryTees?: {
    categoryId: number;
    categoryName: string;
    teeId: number;
    teeName: string;
    courseRating: number;
    slopeRating: number;
  }[];
  // Categories for filtering (only for tour competitions)
  categories?: TourCategory[];
}

export interface TeamLeaderboardEntry {
  teamId: number;
  teamName: string;
  status: "NOT_STARTED" | "IN_PROGRESS" | "FINISHED";
  displayProgress: string; // E.g., "Starts 09:30", "Thru 14", or "F" for Finished.
  totalRelativeScore: number | null; // Null if not started.
  totalShots: number | null; // Null if not started.
  teamPoints: number | null; // Null if not started.
  startTime: string | null; // Start time from tee time data
  droppedParticipantIds: number[]; // Player rounds left out of the team sum (worst rounds rule)
}

export interface Document {
  id: number;
  title: string;
  content: string;
  type: string;
  series_id: number;
  created_at: string;
  updated_at: string;
}

export interface CreateDocumentDto {
  title: string;
  content: string;
  type: string;
  series_id: number;
}

export interface UpdateDocumentDto {
  title?: string;
  content?: string;
  type?: string;
}

export interface CreateSeriesDocumentDto {
  title: string;
  content: string;
}

export interface UpdateSeriesDocumentDto {
  title?: string;
  content?: string;
}

// Tour enrollment types
export type TourEnrollmentStatus = "pending" | "requested" | "active";
export type TourEnrollmentMode = "closed" | "request";
export type TourVisibility = "private" | "public";
export type TourScoringMode = "gross" | "net" | "both";
export type TourScoringFormat = "stroke_play" | "stableford";

// Course tee types
export type TeeRatingGender = "men" | "women";

export interface CourseTeeRating {
  id: number;
  tee_id: number;
  gender: TeeRatingGender;
  course_rating: number;
  slope_rating: number;
  created_at: string;
  updated_at: string;
}

export interface CreateCourseTeeRatingDto {
  gender: TeeRatingGender;
  course_rating: number;
  slope_rating?: number;
}

export interface UpdateCourseTeeRatingDto {
  course_rating?: number;
  slope_rating?: number;
}

export interface CourseTee {
  id: number;
  course_id: number;
  name: string;
  color?: string;
  // Legacy fields (kept for backward compatibility, use ratings array instead)
  course_rating: number;
  slope_rating: number;
  stroke_index?: number[];
  pars?: number[];
  // Gender-specific ratings (preferred for new code)
  ratings?: CourseTeeRating[];
  created_at: string;
  updated_at: string;
}

export interface CreateCourseTeeDto {
  name: string;
  color?: string;
  // Legacy fields (optional if ratings provided)
  course_rating?: number;
  slope_rating?: number;
  stroke_index?: number[];
  pars?: number[];
  // Gender-specific ratings (preferred)
  ratings?: CreateCourseTeeRatingDto[];
}

export interface UpdateCourseTeeDto {
  name?: string;
  color?: string;
  // Legacy fields
  course_rating?: number;
  slope_rating?: number;
  stroke_index?: number[];
  pars?: number[];
  // Gender-specific ratings can be updated via separate endpoints
}

// Handicap calculation types
export interface HandicapCalculation {
  handicap_index: number;
  course_handicap: number;
  strokes_per_hole: number[];
}

export interface NetScoreResult {
  gross_scores: number[];
  net_scores: number[];
  gross_total: number;
  net_total: number;
  course_handicap: number;
}

export interface Tour {
  id: number;
  name: string;
  description?: string;
  owner_id: number;
  enrollment_mode: TourEnrollmentMode;
  visibility: TourVisibility;
  scoring_mode: TourScoringMode;
  scoring_format: TourScoringFormat;
  banner_image_url?: string;
  landing_document_id?: number;
  point_template_id?: number;
  default_course_id?: number | null;
  default_tee_id?: number | null;
  default_tee_color?: string | null;
  counting_competitions?: number | null;
  doped_handicap_enabled?: boolean;
  created_at: string;
  updated_at: string;
}

export interface TourEnrollment {
  id: number;
  tour_id: number;
  player_id?: number;
  email: string | null;
  name: string | null;
  status: TourEnrollmentStatus;
  playing_handicap?: number;
  category_id?: number;
  created_at: string;
  updated_at: string;
}

// Tour category types
export interface TourCategory {
  id: number;
  tour_id: number;
  name: string;
  description?: string;
  sort_order: number;
  created_at: string;
}

export interface CreateTourCategoryDto {
  name: string;
  description?: string;
  sort_order?: number;
}

export interface UpdateTourCategoryDto {
  name?: string;
  description?: string;
  sort_order?: number;
}

export interface TourCategoryWithCount extends TourCategory {
  enrollment_count: number;
}

export interface TourAdmin {
  id: number;
  tour_id: number;
  user_id: number;
  created_at: string;
}

export interface CreateTourDto {
  name: string;
  description?: string;
  enrollment_mode?: TourEnrollmentMode;
  visibility?: TourVisibility;
  scoring_mode?: TourScoringMode;
  scoring_format?: TourScoringFormat;
  banner_image_url?: string;
  point_template_id?: number;
  doped_handicap_enabled?: boolean;
}

export interface UpdateTourDto {
  name?: string;
  description?: string;
  enrollment_mode?: TourEnrollmentMode;
  visibility?: TourVisibility;
  scoring_mode?: TourScoringMode;
  scoring_format?: TourScoringFormat;
  banner_image_url?: string;
  landing_document_id?: number | null;
  point_template_id?: number | null;
  default_course_id?: number | null;
  default_tee_id?: number | null;
  counting_competitions?: number | null;
  doped_handicap_enabled?: boolean;
}

export interface CreateTourEnrollmentDto {
  email?: string;
  name?: string;
}

export interface TourEnrollmentWithPlayer extends TourEnrollment {
  player_name?: string;
  category_name?: string;
}

export interface TourAdminWithUser extends TourAdmin {
  email: string;
  role: string;
}

// Series admin types
export interface SeriesAdmin {
  id: number;
  series_id: number;
  user_id: number;
  created_at: string;
}

export interface SeriesAdminWithUser extends SeriesAdmin {
  email: string;
  role: string;
}

// Competition admin types
export interface CompetitionAdmin {
  id: number;
  competition_id: number;
  user_id: number;
  created_at: string;
}

export interface CompetitionAdminWithUser extends CompetitionAdmin {
  email: string;
  role: string;
}

// Tour document types
export interface TourDocument {
  id: number;
  title: string;
  content: string;
  type: string;
  tour_id: number;
  created_at: string;
  updated_at: string;
}

export interface CreateTourDocumentDto {
  title: string;
  content: string;
  type?: string;
  tour_id: number;
}

export interface UpdateTourDocumentDto {
  title?: string;
  content?: string;
  type?: string;
}

// Tour standings types
export interface TourPlayerStanding {
  player_id: number;
  player_name: string;
  handicap_index?: number;
  category_id?: number;
  category_name?: string;
  actual_points: number; // Points from finalized competitions only
  projected_points: number; // Points including all competitions
  total_points: number; // DEPRECATED but kept for backward compatibility (= projected_points)
  competitions_played: number;
  position: number;
  // Present when the tour has doped_handicap_enabled
  doped_handicap?: number;
  doped_handicap_rounds?: number;
  competitions: {
    competition_id: number;
    competition_name: string;
    competition_date: string;
    scoring_format?: TourScoringFormat;
    points: number;
    position: number;
    score_relative_to_par: number;
    stableford_points?: number;
    net_score_relative_to_par?: number;
    course_handicap?: number;
    is_projected?: boolean; // True if from active/non-finalized competition
    counts_toward_projected?: boolean;
    counts_toward_actual?: boolean;
  }[];
}

export interface DopedHandicapRound {
  competition_id: number;
  competition_name: string;
  competition_date: string;
  holes: number;
  net_stableford_points: number | null;
  net_relative_to_par: number | null;
  shortfall: number;
  is_projected: boolean;
}

export interface DopedHandicapSummary {
  player_id: number; // Same key as standings: player_id or negative enrollment id
  player_name: string;
  doped_handicap: number; // Mean shortfall over 18 holes, 1 decimal
  rounds_counted: number;
  rounds: DopedHandicapRound[];
}

export interface TourStandings {
  tour: Tour;
  player_standings: TourPlayerStanding[];
  total_competitions: number;
  scoring_mode: TourScoringMode;
  scoring_format: TourScoringFormat;
  selected_scoring_type?: "gross" | "net";
  point_template?: {
    id: number;
    name: string;
  };
  categories?: TourCategory[];
  selected_category_id?: number;
  has_projected_results?: boolean; // True if standings include live/non-finalized results
}

// Tour competition registration types (for open-start competitions)
export type RegistrationStatus =
  | "looking_for_group"
  | "registered"
  | "playing"
  | "finished"
  | "withdrawn";

export type RegistrationMode = "solo" | "looking_for_group" | "create_group";

export interface TourCompetitionRegistration {
  id: number;
  competition_id: number;
  player_id: number;
  enrollment_id: number;
  tee_time_id?: number;
  participant_id?: number;
  status: RegistrationStatus;
  group_created_by?: number;
  registered_at: string;
  started_at?: string;
  finished_at?: string;
}

export interface TourCompetitionRegistrationWithDetails
  extends TourCompetitionRegistration {
  player_name: string;
  handicap?: number;
  category_name?: string;
}

export interface CreateRegistrationDto {
  mode: RegistrationMode;
}

export interface AvailablePlayer {
  player_id: number;
  name: string;
  handicap?: number;
  status: "looking_for_group" | "available" | "in_group" | "playing" | "finished";
  group_tee_time_id?: number;
}

export interface PlayingGroup {
  tee_time_id: number;
  players: {
    player_id: number;
    name: string;
    handicap?: number;
    is_you?: boolean;
  }[];
  max_players: number;
}

export interface RegistrationResponse {
  registration: TourCompetitionRegistration;
  group?: PlayingGroup;
}

export interface ActiveRoundGroupMember {
  name: string;
  handicap?: number;
}

export interface ActiveRound {
  tour_id: number;
  tour_name: string;
  competition_id: number;
  competition_name: string;
  course_name: string;
  tee_time_id: number;
  participant_id: number;
  holes_played: number;
  current_score: string;
  group: ActiveRoundGroupMember[];
  open_until?: string;
  status: "playing" | "finished";
}

// Competition group types (Phase 15G)
export type CompetitionGroupStatus = "registered" | "on_course" | "finished";

export interface CompetitionGroupMember {
  player_id: number;
  participant_id: number;
  name: string;
  handicap?: number;
  category_name?: string;
  registration_status: RegistrationStatus;
  holes_played: number;
  current_score: string; // e.g., "+2", "-1", "E"
  score: number[]; // Full 18-hole score array for admin editing
  is_dq: boolean;
}

export interface CompetitionGroup {
  tee_time_id: number;
  status: CompetitionGroupStatus;
  members: CompetitionGroupMember[];
  // Aggregate info for the group
  started_at?: string;
  finished_at?: string;
}

// Competition Category Tee Mapping (Phase 4)
export interface CompetitionCategoryTee {
  id: number;
  competition_id: number;
  category_id: number;
  category_name?: string;
  tee_id: number;
  tee_name?: string;
  tee_color?: string;
  created_at?: string;
}

export interface SetCompetitionCategoryTeesDto {
  mappings: { categoryId: number; teeId: number }[];
}

// Player Profile types
export type HandicapSource = "manual" | "calculated" | "import";
export type ProfileVisibility = "public" | "friends" | "private";

export interface HandicapHistoryEntry {
  id: number;
  player_id: number;
  handicap_index: number;
  effective_date: string;
  source: HandicapSource;
  notes?: string;
  created_at: string;
}

export interface PlayerProfile {
  player_id: number;
  display_name?: string;
  bio?: string;
  avatar_url?: string;
  home_club_id?: number;
  home_club_name?: string;
  visibility: ProfileVisibility;
  created_at: string;
  updated_at: string;
}

export interface PlayerProfileFull {
  // Player base
  id: number;
  name: string;
  handicap: number;
  user_id?: number;
  gender?: "male" | "female";

  // Profile extended
  display_name?: string;
  bio?: string;
  avatar_url?: string;
  home_club_id?: number;
  home_club_name?: string;
  visibility: ProfileVisibility;

  // Stats (MVP)
  competitions_played: number;
  total_rounds: number;
  best_score?: number;
  average_score?: number;

  // Handicap history
  handicap_history: HandicapHistoryEntry[];
}

export interface PlayerRoundHistory {
  participant_id: number;
  competition_id: number;
  competition_name: string;
  competition_date: string;
  course_id: number;
  course_name: string;
  gross_score: number;
  net_score?: number;
  relative_to_par: number;
  holes_played: number;
}

export interface CreatePlayerProfileDto {
  display_name?: string;
  bio?: string;
  avatar_url?: string;
  home_club_id?: number;
  visibility?: ProfileVisibility;
}

export interface UpdatePlayerProfileDto {
  display_name?: string;
  bio?: string;
  avatar_url?: string;
  home_club_id?: number | null;
  visibility?: ProfileVisibility;
  gender?: "male" | "female";
}

export interface RecordHandicapDto {
  handicap_index: number;
  effective_date?: string;
  notes?: string;
}

export interface HandicapWithHistory {
  current: number;
  history: HandicapHistoryEntry[];
}

// ============================================================================
// Casual Games Types
// ============================================================================

export type GameStatus = 'setup' | 'ready' | 'active' | 'completed';
export type GameScoringMode = 'gross' | 'net' | 'both';

export interface Game {
  id: number;
  owner_id: number;
  course_id: number;
  name?: string;
  game_type: string;
  scoring_mode: GameScoringMode;
  status: GameStatus;
  custom_settings?: Record<string, any>;
  scheduled_date?: string;
  started_at?: string;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface GamePlayer {
  id: number;
  game_id: number;
  player_id?: number;
  player_name?: string; // Joined from players table
  player_display_name?: string; // Joined from players table
  guest_name?: string;
  guest_handicap?: number;
  guest_gender?: "male" | "female";
  tee_id?: number;
  play_handicap?: number; // Calculated PHCP based on tee ratings and gender
  display_order: number;
  is_owner: boolean;
  created_at: string;
  updated_at: string;
}

export interface GameGroup {
  id: number;
  game_id: number;
  name?: string;
  start_hole: number;
  group_order: number;
  created_at: string;
  updated_at: string;
}

export interface GameGroupMember {
  id: number;
  game_group_id: number;
  game_player_id: number;
  tee_order: number;
  created_at: string;
}

export interface GameScore {
  id: number;
  game_group_member_id: number;
  score: number[];
  handicap_index?: number;
  is_locked: boolean;
  locked_at?: string;
  custom_data?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface GameScoreWithDetails extends GameScore {
  member_name: string;
  game_player_id: number;
  player_id: number | null;
  guest_name: string | null;
  // Handicap fields for net score display
  course_handicap: number | null;
  stroke_index: number[] | null;
  handicap_strokes_per_hole: number[] | null;
  tee_id: number | null;
  course_rating: number | null;
  slope_rating: number | null;
}

// ============================================================================
// Game DTOs
// ============================================================================

export interface CreateGameDto {
  course_id: number;
  name?: string;
  game_type?: string;
  scoring_mode?: GameScoringMode;
  scheduled_date?: string;
  custom_settings?: Record<string, any>;
}

export interface UpdateGameDto {
  course_id?: number;
  name?: string;
  game_type?: string;
  scoring_mode?: GameScoringMode;
  custom_settings?: Record<string, any>;
  scheduled_date?: string;
}

export interface AddGamePlayerDto {
  player_id?: number;
  guest_name?: string;
  guest_handicap?: number;
  guest_gender?: "male" | "female";
  tee_id?: number;
}

export interface CreateGameGroupDto {
  name?: string;
  start_hole?: number;
}

// ============================================================================
// Game View Types
// ============================================================================

export interface GameLeaderboardEntry {
  memberName: string;
  gamePlayerId: number;
  grossTotal: number;
  netTotal?: number;
  relativeToPar: number;
  netRelativeToPar?: number;
  holesPlayed: number;
  position: number;
  isLocked: boolean;
  startHole: number;
  customData?: Record<string, any>;
}

export interface GameWithDetails extends Game {
  course_name: string;
  owner_name: string;
  player_count: number;
  group_count: number;
}

export interface GameForDashboard {
  game_id: number;
  course_name: string;
  game_type: string;
  status: GameStatus;
  player_count: number;
  my_holes_played: number;
  my_current_score: string; // e.g., "+2", "E", "-3"
  scheduled_date?: string;
  started_at?: string;
}
