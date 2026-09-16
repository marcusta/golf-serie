import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { API_BASE_URL } from "./config";
import type { Series } from "./series";
import type { TeeTimeParticipant } from "./tee-times";

export type CompetitionRoundType = "full_18" | "front_9" | "back_9";

// "whs": course handicap from slope/course rating (default).
// "exact": net = gross - exact handicap index, decimal results, no rating needed.
export type CompetitionHandicapMode = "whs" | "exact";

export interface Competition {
  id: number;
  name: string;
  date: string;
  course_id: number;
  series_id?: number;
  tour_id?: number;
  tee_id?: number;
  point_template_id?: number;
  scoring_format?: TourScoringFormat | null;
  manual_entry_format?: "out_in_total" | "total_only";
  points_multiplier: number;
  venue_type: "outdoor" | "indoor";
  start_mode: "scheduled" | "open";
  open_start?: string;
  open_end?: string;
  round_type: CompetitionRoundType;
  self_organize: boolean;
  handicap_mode?: CompetitionHandicapMode;
  handicap_allowance?: number;
  // Doped handicap side bet (only meaningful when the tour has it enabled)
  use_doped_handicap?: boolean;
  exclude_from_doped_handicap?: boolean;
  // Series team result: worst player rounds per team left out of the sum
  team_drop_worst_count?: number;
  created_at: string;
  updated_at: string;
  participant_count: number;
  is_results_final?: boolean;
  results_finalized_at?: string;
}

// Enhanced Competition interface
export interface EnhancedCompetition extends Competition {
  series_name?: string;
  tour_name?: string;
}

export interface LeaderboardEntry {
  participant: TeeTimeParticipant & {
    player_id?: number;
    handicap_index?: number;
    category_id?: number;
    category_name?: string;
  };
  totalShots: number;
  holesPlayed: number;
  relativeToPar: number;
  startTime: string; // Start time from tee time data
  // Net score fields (only present for tours with net/both scoring mode)
  netTotalShots?: number;
  netRelativeToPar?: number;
  courseHandicap?: number;
  playingHandicap18?: number; // full 18-hole playing handicap for display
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
  // Doped leaderboard variant only
  doped_handicap?: number | null; // frozen value, null when not frozen
  doped_course_handicap?: number; // playing handicap actually used in doped mode
}

export type LeaderboardVariant = "normal" | "doped";

export type TourScoringMode = "gross" | "net" | "both";
export type TourScoringFormat = "stroke_play" | "stableford";

export interface TeeInfo {
  id: number;
  name: string;
  color?: string;
  courseRating: number;
  slopeRating: number;
  strokeIndex?: number[];
}

export interface LeaderboardCategory {
  id: number;
  tour_id: number;
  name: string;
  description?: string;
  sort_order: number;
  created_at: string;
}

export interface CategoryTee {
  categoryId: number;
  categoryName: string;
  teeId: number;
  teeName: string;
  courseRating: number;
  slopeRating: number;
}

export interface LeaderboardResponse {
  entries: LeaderboardEntry[];
  competitionId: number;
  scoringMode?: TourScoringMode;
  scoringFormat?: TourScoringFormat;
  isTourCompetition?: boolean;
  isResultsFinal?: boolean;
  tee?: TeeInfo;
  categoryTees?: CategoryTee[];
  categories?: LeaderboardCategory[];
}

// New interface for team leaderboard entries
export interface TeamLeaderboardEntry {
  teamId: string;
  teamName: string;
  status: "NOT_STARTED" | "IN_PROGRESS" | "FINISHED";
  displayProgress: string; // E.g., "Starts 09:30", "Thru 14", or "F" for Finished.
  totalRelativeScore: number | null; // Null if not started.
  totalShots: number | null; // Null if not started.
  teamPoints: number | null; // Null if not started.
  startTime: string | null; // Start time from tee time data
  droppedParticipantIds?: number[]; // Rounds left out of the team sum (worst rounds rule)
}

export function useCompetitions() {
  return useQuery<Competition[]>({
    queryKey: ["competitions"],
    queryFn: async () => {
      const response = await fetch(`${API_BASE_URL}/competitions`);
      if (!response.ok) {
        throw new Error("Network response was not ok");
      }
      return response.json();
    },
  });
}

export function useCompetition(competitionId: number) {
  return useQuery<EnhancedCompetition>({
    queryKey: ["competition", competitionId],
    queryFn: async () => {
      const competitionResponse = await fetch(
        `${API_BASE_URL}/competitions/${competitionId}`
      );
      if (!competitionResponse.ok) {
        throw new Error("Network response was not ok");
      }
      const competition: Competition = await competitionResponse.json();

      let enhanced: EnhancedCompetition = { ...competition };

      // Fetch series details if series_id exists
      if (competition.series_id) {
        try {
          const seriesResponse = await fetch(
            `${API_BASE_URL}/series/${competition.series_id}`
          );
          if (seriesResponse.ok) {
            const series: Series = await seriesResponse.json();
            enhanced.series_name = series.name;
          }
        } catch (error) {
          console.error("Failed to fetch series details", error);
        }
      }

      // Fetch tour details if tour_id exists
      if (competition.tour_id) {
        try {
          const tourResponse = await fetch(
            `${API_BASE_URL}/tours/${competition.tour_id}`
          );
          if (tourResponse.ok) {
            const tour: { id: number; name: string } = await tourResponse.json();
            enhanced.tour_name = tour.name;
          }
        } catch (error) {
          console.error("Failed to fetch tour details", error);
        }
      }

      return enhanced;
    },
    enabled: competitionId > 0,
  });
}

export function useCompetitionLeaderboard(competitionId: number) {
  return useQuery<LeaderboardEntry[]>({
    queryKey: ["competition", competitionId, "leaderboard"],
    queryFn: async () => {
      const response = await fetch(
        `${API_BASE_URL}/competitions/${competitionId}/leaderboard`
      );
      if (!response.ok) {
        throw new Error("Network response was not ok");
      }
      return response.json();
    },
    enabled: competitionId > 0,
  });
}

/**
 * Fetch leaderboard with full details including tee info and net scores.
 * variant "doped" loads the side-bet leaderboard (same shape, doped handicap applied).
 */
export function useCompetitionLeaderboardWithDetails(
  competitionId: number,
  options: { variant?: LeaderboardVariant; enabled?: boolean } = {}
) {
  const variant = options.variant ?? "normal";
  const queryKey =
    variant === "doped"
      ? ["competition", competitionId, "leaderboard", "details", "doped"]
      : ["competition", competitionId, "leaderboard", "details"];
  return useQuery<LeaderboardResponse>({
    queryKey,
    queryFn: async () => {
      const suffix = variant === "doped" ? "?variant=doped" : "";
      const response = await fetch(
        `${API_BASE_URL}/competitions/${competitionId}/leaderboard/details${suffix}`
      );
      if (!response.ok) {
        throw new Error("Network response was not ok");
      }
      return response.json();
    },
    enabled: competitionId > 0 && (options.enabled ?? true),
  });
}

export function useCompetitionTeamLeaderboard(
  competitionId: number,
  numberOfTeams?: number
) {
  return useQuery<TeamLeaderboardEntry[]>({
    queryKey: ["competition", competitionId, "team-leaderboard", numberOfTeams],
    queryFn: async () => {
      const response = await fetch(
        `${API_BASE_URL}/competitions/${competitionId}/team-leaderboard`
      );
      return response.json();
    },
    enabled: competitionId > 0,
  });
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

export function useCreateCompetition() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateCompetitionDto): Promise<Competition> => {
      const response = await fetch(`${API_BASE_URL}/competitions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to create competition");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["competitions"] });
    },
  });
}

export function useUpdateCompetition() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: number;
      data: UpdateCompetitionDto;
    }): Promise<Competition> => {
      const response = await fetch(`${API_BASE_URL}/competitions/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to update competition");
      return response.json();
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["competitions"] });
      queryClient.invalidateQueries({ queryKey: ["competition", id] });
    },
  });
}

export function useUpdateCompetitionPlayedHoles() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      roundType,
    }: {
      id: number;
      roundType: Extract<CompetitionRoundType, "front_9" | "back_9">;
    }): Promise<Competition> => {
      const response = await fetch(`${API_BASE_URL}/competitions/${id}/played-holes`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ round_type: roundType }),
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error || "Failed to update played holes");
      }
      return response.json();
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["competition", id] });
      queryClient.invalidateQueries({
        queryKey: ["tee-times", "competition", id],
      });
      queryClient.invalidateQueries({
        queryKey: ["competition", id, "leaderboard"],
      });
      queryClient.invalidateQueries({
        queryKey: ["competition", id, "leaderboard", "details"],
      });
    },
  });
}

export function useDeleteCompetition() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number): Promise<void> => {
      const response = await fetch(`${API_BASE_URL}/competitions/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete competition");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["competitions"] });
    },
  });
}

// Competition Category Tee Mapping types and hooks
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

export interface CategoryTeeMapping {
  categoryId: number;
  teeId: number;
}

export function useCompetitionCategoryTees(competitionId: number) {
  return useQuery<CompetitionCategoryTee[]>({
    queryKey: ["competition", competitionId, "category-tees"],
    queryFn: async () => {
      const response = await fetch(
        `${API_BASE_URL}/competitions/${competitionId}/category-tees`
      );
      if (!response.ok) {
        throw new Error("Failed to fetch category-tee mappings");
      }
      const data = await response.json();
      return data.categoryTees;
    },
    enabled: competitionId > 0,
  });
}

export function useSetCompetitionCategoryTees() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      competitionId,
      mappings,
    }: {
      competitionId: number;
      mappings: CategoryTeeMapping[];
    }): Promise<CompetitionCategoryTee[]> => {
      const response = await fetch(
        `${API_BASE_URL}/competitions/${competitionId}/category-tees`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mappings }),
        }
      );
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to set category-tee mappings");
      }
      const data = await response.json();
      return data.categoryTees;
    },
    onSuccess: (_, { competitionId }) => {
      queryClient.invalidateQueries({
        queryKey: ["competition", competitionId, "category-tees"],
      });
    },
  });
}

// Competition Results Finalization

export interface FinalizeResultsResponse {
  success: boolean;
  message: string;
  competition_id: number;
}

export interface UnfinishedParticipant {
  participant_id: number;
  player_name: string;
  holes_played: number;
  expected_holes: number;
  is_locked: boolean;
}

/**
 * Participants whose scores would be excluded by finalize (missing holes or
 * unlocked scorecard). Call before finalizing to warn the admin.
 */
export async function fetchFinalizeCheck(
  competitionId: number
): Promise<UnfinishedParticipant[]> {
  const response = await fetch(
    `${API_BASE_URL}/competitions/${competitionId}/finalize-check`,
    { credentials: "include" }
  );
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || "Failed to check competition scores");
  }
  const data: { unfinished: UnfinishedParticipant[] } = await response.json();
  return data.unfinished;
}

export function useFinalizeCompetitionResults() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (competitionId: number): Promise<FinalizeResultsResponse> => {
      const response = await fetch(
        `${API_BASE_URL}/competitions/${competitionId}/finalize`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
        }
      );
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to finalize results");
      }
      return response.json();
    },
    onSuccess: (_, competitionId) => {
      // Invalidate competition and related queries
      queryClient.invalidateQueries({ queryKey: ["competition", competitionId] });
      queryClient.invalidateQueries({ queryKey: ["competitions"] });
      // Invalidate tour-related queries if this is a tour competition
      queryClient.invalidateQueries({ queryKey: ["tour-standings"] });
      queryClient.invalidateQueries({ queryKey: ["tour-competitions"] });
    },
  });
}

// Doped handicap freeze

export interface FreezeDopedHandicapsResponse {
  updated: number;
  participants: {
    participant_id: number;
    player_name: string;
    doped_handicap: number;
  }[];
}

/**
 * Freeze the doped handicap on every participant. Without force only
 * participants without a value get one.
 */
export function useFreezeDopedHandicaps() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      competitionId,
      force = false,
    }: {
      competitionId: number;
      force?: boolean;
    }): Promise<FreezeDopedHandicapsResponse> => {
      const response = await fetch(
        `${API_BASE_URL}/competitions/${competitionId}/doped-handicaps/freeze`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ force }),
        }
      );
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error || "Failed to freeze doped handicaps");
      }
      return response.json();
    },
    onSuccess: (_, { competitionId }) => {
      queryClient.invalidateQueries({
        queryKey: ["tee-times", "competition", competitionId],
      });
      queryClient.invalidateQueries({
        queryKey: ["competition-participants", competitionId],
      });
      queryClient.invalidateQueries({
        queryKey: ["competition", competitionId, "leaderboard", "details", "doped"],
      });
    },
  });
}

// Competition Admin types and hooks
export interface CompetitionAdmin {
  id: number;
  competition_id: number;
  user_id: number;
  email: string;
  role: string;
  created_at: string;
}

export function useCompetitionAdmins(competitionId: number) {
  return useQuery<CompetitionAdmin[]>({
    queryKey: ["competition", competitionId, "admins"],
    queryFn: async () => {
      const response = await fetch(
        `${API_BASE_URL}/competitions/${competitionId}/admins`,
        {
          credentials: "include",
        }
      );
      if (!response.ok) {
        throw new Error("Network response was not ok");
      }
      return response.json();
    },
    enabled: competitionId > 0,
  });
}

export function useAddCompetitionAdmin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      competitionId,
      userId,
    }: {
      competitionId: number;
      userId: number;
    }) => {
      const response = await fetch(
        `${API_BASE_URL}/competitions/${competitionId}/admins`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({ userId }),
        }
      );
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to add admin");
      }
      return response.json();
    },
    onSuccess: (_, { competitionId }) => {
      queryClient.invalidateQueries({
        queryKey: ["competition", competitionId, "admins"],
      });
    },
  });
}

export function useRemoveCompetitionAdmin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      competitionId,
      userId,
    }: {
      competitionId: number;
      userId: number;
    }) => {
      const response = await fetch(
        `${API_BASE_URL}/competitions/${competitionId}/admins/${userId}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to remove admin");
      }
      return response.json();
    },
    onSuccess: (_, { competitionId }) => {
      queryClient.invalidateQueries({
        queryKey: ["competition", competitionId, "admins"],
      });
    },
  });
}

// Stand-alone competitions hook
export function useStandAloneCompetitions() {
  return useQuery<Competition[]>({
    queryKey: ["competitions", "standalone"],
    queryFn: async () => {
      const response = await fetch(`${API_BASE_URL}/competitions/standalone`, {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Network response was not ok");
      }
      return response.json();
    },
  });
}
