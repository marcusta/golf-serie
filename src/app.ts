import { Database } from "bun:sqlite";
import { Hono, type Context } from "hono";
import type { CreateCompetitionGuestDto } from "./types";
import { cors } from "hono/cors";
import { createAuthApi } from "./api/auth";
import { createClubsApi } from "./api/clubs";
import { createCompetitionCategoryTeesApi } from "./api/competition-category-tees";
import { createCompetitionsApi } from "./api/competitions";
import { createCoursesApi } from "./api/courses";
import { createDocumentsApi } from "./api/documents";
import { createParticipantsApi } from "./api/participants";
import { createPlayersApi } from "./api/players";
import { createPointTemplatesApi } from "./api/point-templates";
import { createSeriesApi } from "./api/series";
import { createTeamsApi } from "./api/teams";
import { createTeeTimesApi } from "./api/tee-times";
import { createToursApi } from "./api/tours";
import { createGamesApi } from "./api/games";
import { createGameScoresApi } from "./api/game-scores";
import { createAuthMiddleware, requireAuth, requireRole } from "./middleware/auth";
import { createAuthService } from "./services/auth.service";
import { ClubService } from "./services/club.service";
import { CompetitionCategoryTeeService } from "./services/competition-category-tee.service";
import { CompetitionService } from "./services/competition-service";
import { CourseService } from "./services/course-service";
import { CourseTeeService } from "./services/course-tee.service";
import { DocumentService } from "./services/document-service";
import { ParticipantService } from "./services/participant-service";
import { CompetitionGuestService } from "./services/competition-guest-service";
import { createPlayerService } from "./services/player.service";
import { createPlayerProfileService } from "./services/player-profile.service";
import { createPointTemplateService } from "./services/point-template.service";
import { SeriesService } from "./services/series-service";
import { TeamService } from "./services/team-service";
import { TeeTimeService } from "./services/tee-time-service";
import { createSeriesAdminService } from "./services/series-admin.service";
import { createCompetitionAdminService } from "./services/competition-admin.service";
import { createTourAdminService } from "./services/tour-admin.service";
import { createTourCategoryService } from "./services/tour-category.service";
import { TourDocumentService } from "./services/tour-document.service";
import { createTourEnrollmentService } from "./services/tour-enrollment.service";
import { createTourCompetitionRegistrationService } from "./services/tour-competition-registration.service";
import { createTourService } from "./services/tour.service";
import { createTourCompetitionRegistrationApi } from "./api/tour-competition-registration";
import { createCompetitionResultsService } from "./services/competition-results.service";
import { GameService } from "./services/game.service";
import { GameGroupService } from "./services/game-group.service";
import { GameScoreService } from "./services/game-score.service";
import { createParticipantPlayersService } from "./services/participant-players.service";

export function createApp(db: Database): Hono {
  // Initialize services
  const clubService = new ClubService(db);
  const courseTeeService = new CourseTeeService(db);
  const courseService = new CourseService(db, courseTeeService, clubService);
  const teamService = new TeamService(db);
  const competitionService = new CompetitionService(db);
  const competitionCategoryTeeService = new CompetitionCategoryTeeService(db);
  const teeTimeService = new TeeTimeService(db);
  const participantService = new ParticipantService(db);
  const competitionGuestService = new CompetitionGuestService(db);
  const seriesService = new SeriesService(db, competitionService);
  const seriesAdminService = createSeriesAdminService(db);
  const competitionAdminService = createCompetitionAdminService(db);
  const documentService = new DocumentService(db);
  const playerService = createPlayerService(db);
  const playerProfileService = createPlayerProfileService(db);
  const pointTemplateService = createPointTemplateService(db);
  const tourService = createTourService(db);
  const tourEnrollmentService = createTourEnrollmentService(db);
  const tourAdminService = createTourAdminService(db);
  const tourDocumentService = new TourDocumentService(db);
  const tourCategoryService = createTourCategoryService(db);
  const tourCompetitionRegistrationService = createTourCompetitionRegistrationService(db);
  const competitionResultsService = createCompetitionResultsService(db);
  const gameService = new GameService(db);
  const gameGroupService = new GameGroupService(db);
  const gameScoreService = new GameScoreService(db);
  const participantPlayersService = createParticipantPlayersService(db);

  // Auth service with auto-enrollment dependencies
  const authService = createAuthService(db, {
    tourEnrollmentService,
    playerService,
    playerProfileService,
  });

  // Initialize APIs
  const clubsApi = createClubsApi(clubService);
  const coursesApi = createCoursesApi(courseService, courseTeeService);
  const teamsApi = createTeamsApi(teamService);
  const competitionsApi = createCompetitionsApi(competitionService);
  const competitionCategoryTeesApi = createCompetitionCategoryTeesApi(
    competitionCategoryTeeService
  );
  const teeTimesApi = createTeeTimesApi(teeTimeService);
  const participantsApi = createParticipantsApi(participantService);
  const seriesApi = createSeriesApi(seriesService);
  const documentsApi = createDocumentsApi(documentService);
  const authApi = createAuthApi(authService);
  const playersApi = createPlayersApi(playerService, playerProfileService);
  const pointTemplatesApi = createPointTemplatesApi(pointTemplateService);
  const toursApi = createToursApi(tourService, tourEnrollmentService, tourAdminService, tourDocumentService, tourCategoryService, pointTemplateService);
  const tourCompetitionRegistrationApi = createTourCompetitionRegistrationApi(
    tourCompetitionRegistrationService,
    tourEnrollmentService,
    playerService
  );
  const gamesApi = createGamesApi(gameService, gameGroupService, gameScoreService);
  const gameScoresApi = createGameScoresApi(gameScoreService);

  // Create Hono app
  const app = new Hono();

  const corsOrigins = new Set(
    (process.env.CORS_ORIGINS ?? "")
      .split(",")
      .map((origin) => origin.trim())
      .filter((origin) => origin.length > 0)
  );
  corsOrigins.add("http://localhost:5173");

  // Add CORS middleware
  app.use(
    "*",
    cors({
      origin: (origin) => {
        if (!origin) {
          return undefined;
        }
        return corsOrigins.has(origin) ? origin : undefined;
      },
      allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
      allowHeaders: ["Content-Type", "Authorization"],
      credentials: true, // Required for cookies
    })
  );

  // Add request logging
  app.use("*", async (c, next) => {
    console.log(`${c.req.method} ${c.req.url}`);
    await next();
  });

  // API responses must never be reused from the browser HTTP cache
  app.use("/api/*", async (c, next) => {
    await next();
    c.header("Cache-Control", "no-store");
  });

  // Add auth middleware to attach user to context
  app.use("*", createAuthMiddleware(authService));

  // Mount auth API routes
  app.route("/api/auth", authApi);

  // Users endpoint with pagination and filtering (for admin user management)
  // Query params: limit (default 50, max 100), offset (default 0), search (email substring), role
  app.get("/api/users", (c) => {
    const user = c.get("user");
    if (!user) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    // Only allow admins to list users
    if (user.role !== "SUPER_ADMIN" && user.role !== "ORGANIZER" && user.role !== "ADMIN") {
      return c.json({ error: "Forbidden" }, 403);
    }

    // Parse query parameters
    const limitParam = c.req.query("limit");
    const offsetParam = c.req.query("offset");
    const search = c.req.query("search") || undefined;
    const role = c.req.query("role") || undefined;

    // Parse numeric parameters with defaults
    const limit = limitParam ? parseInt(limitParam, 10) : 50;
    const offset = offsetParam ? parseInt(offsetParam, 10) : 0;

    // Check for NaN from invalid input
    if (Number.isNaN(limit) || Number.isNaN(offset)) {
      return c.json({ error: "Invalid limit or offset parameter" }, 400);
    }

    const result = authService.getUsers({ limit, offset, search, role });
    return c.json(result);
  });

  // Update user role (SUPER_ADMIN only)
  app.put("/api/users/:id/role", requireRole("SUPER_ADMIN"), async (c) => {
    const requestingUser = c.get("user");
    const userId = parseInt(c.req.param("id"));

    // Prevent changing own role
    if (userId === requestingUser!.id) {
      return c.json({ error: "Cannot change your own role" }, 400);
    }

    try {
      const body = await c.req.json();
      const { role } = body;

      if (!role) {
        return c.json({ error: "Role is required" }, 400);
      }

      const updatedUser = authService.updateUserRole(userId, role);
      return c.json(updatedUser);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Internal server error";
      return c.json({ error: message }, 400);
    }
  });

  // Get user player profile (SUPER_ADMIN only)
  app.get("/api/admin/users/:userId/player-profile", requireRole("SUPER_ADMIN"), async (c) => {
    const userId = parseInt(c.req.param("userId"));

    const userWithPlayer = authService.getUserWithPlayer(userId);
    if (!userWithPlayer) {
      return c.json({ error: "User not found" }, 404);
    }

    return c.json(userWithPlayer);
  });

  // Update user player profile (SUPER_ADMIN only)
  // Creates a player profile if the user doesn't have one
  app.put("/api/admin/users/:userId/player-profile", requireRole("SUPER_ADMIN"), async (c) => {
    const userId = parseInt(c.req.param("userId"));

    let userWithPlayer = authService.getUserWithPlayer(userId);
    if (!userWithPlayer) {
      return c.json({ error: "User not found" }, 404);
    }

    try {
      const body = await c.req.json();
      const { handicap, gender, home_club_id } = body;

      let playerId: number;

      // Create player if user doesn't have one
      if (!userWithPlayer.player) {
        // Extract name from email (part before @)
        const emailName = userWithPlayer.email.split("@")[0];
        // Convert to readable name (replace dots/underscores with spaces, capitalize)
        const playerName = emailName
          .replace(/[._]/g, " ")
          .split(" ")
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
          .join(" ");

        const newPlayer = playerService.create(
          { name: playerName, handicap: handicap ?? null, user_id: userId },
          userId
        );
        playerId = newPlayer.id;

        // Create the profile as well
        playerProfileService.getOrCreateProfile(playerId);
      } else {
        playerId = userWithPlayer.player.id;

        // Update handicap in players table
        if (handicap !== undefined) {
          playerService.update(playerId, { handicap });
        }
      }

      // Update gender in players table and home_club_id in player_profiles table
      if (gender !== undefined || home_club_id !== undefined) {
        const profileUpdates: { gender?: "male" | "female"; home_club_id?: number | null } = {};
        if (gender !== undefined) {
          profileUpdates.gender = gender;
        }
        if (home_club_id !== undefined) {
          profileUpdates.home_club_id = home_club_id;
        }
        playerProfileService.getOrCreateProfile(playerId);
        playerProfileService.updateProfile(playerId, profileUpdates);
      }

      // Return updated data
      const updatedUserWithPlayer = authService.getUserWithPlayer(userId);
      return c.json(updatedUserWithPlayer);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Internal server error";
      return c.json({ error: message }, 400);
    }
  });

  // Mount players API routes
  app.route("/api/players", playersApi);

  // Mount point templates API routes
  app.route("/api/point-templates", pointTemplatesApi);

  // Mount tours API routes
  app.route("/api/tours", toursApi);

  // Mount tour competition registration API routes (for /api/competitions/:id/register etc.)
  app.route("/api/competitions", tourCompetitionRegistrationApi);

  // Player enrollments endpoint - get current player's tour enrollments
  app.get("/api/player/enrollments", async (c) => {
    const user = c.get("user");
    if (!user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    // Get the player ID associated with this user
    const player = playerService.findByUserId(user.id);
    if (!player) {
      return c.json([]);
    }

    const enrollments = tourEnrollmentService.getEnrollmentsForPlayer(player.id);
    return c.json(enrollments);
  });

  // Player active rounds endpoint - get all active rounds across tours (15C.3)
  app.get("/api/player/active-rounds", async (c) => {
    const user = c.get("user");
    if (!user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    // Get the player ID associated with this user
    const player = playerService.findByUserId(user.id);
    if (!player) {
      return c.json([]);
    }

    try {
      const activeRounds = await tourCompetitionRegistrationService.getActiveRounds(player.id);
      return c.json(activeRounds);
    } catch (error: any) {
      console.error("Active rounds error:", error);
      return c.json({ error: error.message || "Internal server error" }, 500);
    }
  });

  // Club routes
  app.post("/api/clubs", requireRole("ORGANIZER", "SUPER_ADMIN"), async (c) => {
    return await clubsApi.create(c.req.raw);
  });

  app.get("/api/clubs", async (c) => {
    return await clubsApi.findAll();
  });

  app.get("/api/clubs/:id", async (c) => {
    const id = parseInt(c.req.param("id"));
    return await clubsApi.findById(c.req.raw, id);
  });

  app.put("/api/clubs/:id", requireRole("ORGANIZER", "SUPER_ADMIN"), async (c) => {
    const id = parseInt(c.req.param("id"));
    return await clubsApi.update(c.req.raw, id);
  });

  app.delete("/api/clubs/:id", requireRole("ORGANIZER", "SUPER_ADMIN"), async (c) => {
    const id = parseInt(c.req.param("id"));
    return await clubsApi.delete(c.req.raw, id);
  });

  // Course routes
  app.post("/api/courses", requireRole("ORGANIZER", "SUPER_ADMIN"), async (c) => {
    return await coursesApi.create(c.req.raw);
  });

  app.get("/api/courses", async (c) => {
    return await coursesApi.findAll();
  });

  // Admin courses endpoint with pagination and filtering
  // Query params: limit (default 50, max 100), offset (default 0), search (name substring), holeCount (9|18), hasTees (true|false)
  app.get("/api/admin/courses", requireRole("SUPER_ADMIN", "ORGANIZER", "ADMIN"), (c) => {
    // Parse query parameters
    const limitParam = c.req.query("limit");
    const offsetParam = c.req.query("offset");
    const search = c.req.query("search") || undefined;
    const holeCountParam = c.req.query("holeCount");
    const hasTeesParam = c.req.query("hasTees");

    // Parse numeric parameters with defaults
    const limit = limitParam ? parseInt(limitParam, 10) : 50;
    const offset = offsetParam ? parseInt(offsetParam, 10) : 0;

    // Check for NaN from invalid input
    if (Number.isNaN(limit) || Number.isNaN(offset)) {
      return c.json({ error: "Invalid limit or offset parameter" }, 400);
    }

    // Parse holeCount (must be 9 or 18)
    let holeCount: 9 | 18 | undefined;
    if (holeCountParam) {
      const parsed = parseInt(holeCountParam, 10);
      if (parsed === 9 || parsed === 18) {
        holeCount = parsed;
      }
    }

    // Parse hasTees (true/false)
    let hasTees: boolean | undefined;
    if (hasTeesParam === "true") {
      hasTees = true;
    } else if (hasTeesParam === "false") {
      hasTees = false;
    }

    return coursesApi.getCoursesPagedAdmin({ limit, offset, search, holeCount, hasTees });
  });

  app.get("/api/courses/:id", async (c) => {
    const id = parseInt(c.req.param("id"));
    return await coursesApi.findById(c.req.raw, id);
  });

  app.put("/api/courses/:id", requireRole("ORGANIZER", "SUPER_ADMIN"), async (c) => {
    const id = parseInt(c.req.param("id"));
    return await coursesApi.update(c.req.raw, id);
  });

  app.delete("/api/courses/:id", requireRole("ORGANIZER", "SUPER_ADMIN"), async (c) => {
    const id = parseInt(c.req.param("id"));
    return await coursesApi.delete(id);
  });

  app.put("/api/courses/:id/holes", requireRole("ORGANIZER", "SUPER_ADMIN"), async (c) => {
    const id = parseInt(c.req.param("id"));
    return await coursesApi.updateHoles(c.req.raw, id);
  });

  app.post("/api/courses/import", requireRole("ORGANIZER", "SUPER_ADMIN"), async (c) => {
    return await coursesApi.importCourses(c.req.raw);
  });

  app.post("/api/courses/:id/import", requireRole("ORGANIZER", "SUPER_ADMIN"), async (c) => {
    const id = parseInt(c.req.param("id"));
    return await coursesApi.importForCourse(c.req.raw, id);
  });

  // Course Tee routes
  app.get("/api/courses/:courseId/tees", async (c) => {
    const courseId = parseInt(c.req.param("courseId"));
    return await coursesApi.getTees(courseId);
  });

  app.get("/api/courses/:courseId/tees/:teeId", async (c) => {
    const courseId = parseInt(c.req.param("courseId"));
    const teeId = parseInt(c.req.param("teeId"));
    return await coursesApi.getTee(courseId, teeId);
  });

  app.post("/api/courses/:courseId/tees", requireRole("ORGANIZER", "SUPER_ADMIN"), async (c) => {
    const courseId = parseInt(c.req.param("courseId"));
    return await coursesApi.createTee(c.req.raw, courseId);
  });

  app.put("/api/courses/:courseId/tees/:teeId", requireRole("ORGANIZER", "SUPER_ADMIN"), async (c) => {
    const courseId = parseInt(c.req.param("courseId"));
    const teeId = parseInt(c.req.param("teeId"));
    return await coursesApi.updateTee(c.req.raw, courseId, teeId);
  });

  app.delete("/api/courses/:courseId/tees/:teeId", requireRole("ORGANIZER", "SUPER_ADMIN"), async (c) => {
    const courseId = parseInt(c.req.param("courseId"));
    const teeId = parseInt(c.req.param("teeId"));
    return await coursesApi.deleteTee(courseId, teeId);
  });

  // Course Tee Rating routes
  app.get("/api/courses/:courseId/tees/:teeId/ratings", async (c) => {
    const courseId = parseInt(c.req.param("courseId"));
    const teeId = parseInt(c.req.param("teeId"));
    return await coursesApi.getTeeRatings(courseId, teeId);
  });

  app.get("/api/courses/:courseId/tees/:teeId/ratings/:gender", async (c) => {
    const courseId = parseInt(c.req.param("courseId"));
    const teeId = parseInt(c.req.param("teeId"));
    const gender = c.req.param("gender");
    return await coursesApi.getTeeRatingByGender(courseId, teeId, gender);
  });

  app.post("/api/courses/:courseId/tees/:teeId/ratings", requireRole("ORGANIZER", "SUPER_ADMIN"), async (c) => {
    const courseId = parseInt(c.req.param("courseId"));
    const teeId = parseInt(c.req.param("teeId"));
    return await coursesApi.upsertTeeRating(c.req.raw, courseId, teeId);
  });

  app.put("/api/courses/:courseId/tees/:teeId/ratings/:ratingId", requireRole("ORGANIZER", "SUPER_ADMIN"), async (c) => {
    const courseId = parseInt(c.req.param("courseId"));
    const teeId = parseInt(c.req.param("teeId"));
    const ratingId = parseInt(c.req.param("ratingId"));
    return await coursesApi.updateTeeRating(c.req.raw, courseId, teeId, ratingId);
  });

  app.delete("/api/courses/:courseId/tees/:teeId/ratings/:gender", requireRole("ORGANIZER", "SUPER_ADMIN"), async (c) => {
    const courseId = parseInt(c.req.param("courseId"));
    const teeId = parseInt(c.req.param("teeId"));
    const gender = c.req.param("gender");
    return await coursesApi.deleteTeeRating(courseId, teeId, gender);
  });

  // Team routes
  app.post("/api/teams", requireRole("ORGANIZER", "SUPER_ADMIN"), async (c) => {
    return await teamsApi.create(c.req.raw);
  });

  app.get("/api/teams", async (c) => {
    return await teamsApi.findAll();
  });

  app.get("/api/teams/:id", async (c) => {
    const id = parseInt(c.req.param("id"));
    return await teamsApi.findById(c.req.raw, id);
  });

  app.put("/api/teams/:id", requireRole("ORGANIZER", "SUPER_ADMIN"), async (c) => {
    const id = parseInt(c.req.param("id"));
    return await teamsApi.update(c.req.raw, id);
  });

  // Competition routes
  app.post("/api/competitions", requireRole("ORGANIZER", "SUPER_ADMIN"), async (c) => {
    const user = c.get("user");
    try {
      const body = await c.req.json();
      // Add owner_id from authenticated user
      const dataWithOwner = { ...body, owner_id: user!.id };
      const competition = await competitionService.create(dataWithOwner);
      return c.json(competition, 201);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Internal server error";
      return c.json({ error: message }, 400);
    }
  });

  app.get("/api/competitions", async (c) => {
    return await competitionsApi.findAll();
  });

  // Stand-alone competitions endpoint (must be before :id route)
  app.get("/api/competitions/standalone", requireAuth(), async (c) => {
    const user = c.get("user");
    try {
      const competitions = await competitionService.findStandAlone(user!.id);
      return c.json(competitions);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Internal server error";
      return c.json({ error: message }, 500);
    }
  });

  app.put("/api/competitions/:id/played-holes", async (c) => {
    const id = parseInt(c.req.param("id"));
    const competition = await competitionService.findById(id);
    if (!competition) {
      return c.json({ error: "Competition not found" }, 404);
    }

    const user = c.get("user");
    if (!competition.self_organize) {
      if (!user) {
        return c.json({ error: "Authentication required" }, 401);
      }
      if (!competitionAdminService.canManageCompetition(id, user.id)) {
        return c.json({ error: "Forbidden" }, 403);
      }
    }

    try {
      const body = await c.req.json();
      const keys = Object.keys(body ?? {});
      const roundType = body?.round_type;
      if (
        keys.length !== 1 ||
        (roundType !== "front_9" && roundType !== "back_9")
      ) {
        return c.json(
          { error: "round_type must be front_9 or back_9" },
          400
        );
      }

      const updated = await competitionService.updatePlayedHoles(id, roundType);
      return c.json(updated);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Internal server error";
      const status = message === "Competition not found" ? 404 : 400;
      return c.json({ error: message }, status);
    }
  });

  app.get("/api/competitions/:id", async (c) => {
    const id = parseInt(c.req.param("id"));
    return await competitionsApi.findById(c.req.raw, id);
  });

  app.put("/api/competitions/:id", requireAuth(), async (c) => {
    const user = c.get("user");
    const id = parseInt(c.req.param("id"));
    if (!competitionAdminService.canManageCompetition(id, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await competitionsApi.update(c.req.raw, id);
  });

  app.delete("/api/competitions/:id", requireAuth(), async (c) => {
    const user = c.get("user");
    const id = parseInt(c.req.param("id"));
    if (!competitionAdminService.canManageCompetition(id, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await competitionsApi.delete(id);
  });

  app.get("/api/competitions/:competitionId/participants", async (c) => {
    const competitionId = parseInt(c.req.param("competitionId"));
    return await participantsApi.findAllForCompetition(competitionId);
  });

  app.get("/api/competitions/:competitionId/leaderboard", async (c) => {
    const competitionId = parseInt(c.req.param("competitionId"));
    const variant = c.req.query("variant") === "doped" ? "doped" : "normal";
    return await competitionsApi.getLeaderboard(competitionId, variant);
  });

  // Leaderboard with full details (tee info, net scores).
  // ?variant=doped adds each participant's frozen doped handicap.
  app.get("/api/competitions/:competitionId/leaderboard/details", async (c) => {
    const competitionId = parseInt(c.req.param("competitionId"));
    const variant = c.req.query("variant") === "doped" ? "doped" : "normal";
    return await competitionsApi.getLeaderboardWithDetails(competitionId, variant);
  });

  // Freeze doped handicaps on every participant (NULL only, or all with force)
  app.post("/api/competitions/:competitionId/doped-handicaps/freeze", requireAuth(), async (c) => {
    try {
      const competitionId = parseInt(c.req.param("competitionId"));
      const user = c.get("user");

      if (!competitionAdminService.canManageCompetition(competitionId, user!.id)) {
        return c.json({ error: "Forbidden" }, 403);
      }

      const body = await c.req.json().catch(() => ({}));
      const force = body?.force === true;
      const result = await participantService.freezeDopedHandicaps(competitionId, force);
      return c.json(result);
    } catch (error: any) {
      const status = error.message === "Competition not found" ? 404 : 400;
      return c.json({ error: error.message }, status);
    }
  });

  app.get("/api/competitions/:competitionId/team-leaderboard", async (c) => {
    const competitionId = parseInt(c.req.param("competitionId"));
    return await competitionsApi.getTeamLeaderboard(competitionId);
  });

  // Finalize competition results (calculate and store)
  // Preflight for finalize: participants whose scores are not finished
  app.get("/api/competitions/:competitionId/finalize-check", requireAuth(), async (c) => {
    try {
      const competitionId = parseInt(c.req.param("competitionId"));
      const user = c.get("user");

      if (!competitionAdminService.canManageCompetition(competitionId, user!.id)) {
        return c.json({ error: "Forbidden" }, 403);
      }

      const unfinished = competitionResultsService.getUnfinishedParticipants(competitionId);
      return c.json({ unfinished });
    } catch (error: any) {
      const status = error.message === "Competition not found" ? 404 : 400;
      return c.json({ error: error.message }, status);
    }
  });

  app.post("/api/competitions/:competitionId/finalize", requireAuth(), async (c) => {
    try {
      const competitionId = parseInt(c.req.param("competitionId"));
      const user = c.get("user");

      if (!competitionAdminService.canManageCompetition(competitionId, user!.id)) {
        return c.json({ error: "Forbidden" }, 403);
      }

      // Verify competition exists
      const competition = await competitionService.findById(competitionId);
      if (!competition) {
        return c.json({ error: "Competition not found" }, 404);
      }

      // Finalize results
      competitionResultsService.finalizeCompetitionResults(competitionId);

      return c.json({
        success: true,
        message: "Competition results finalized",
        competition_id: competitionId,
      });
    } catch (error: any) {
      return c.json({ error: error.message }, 400);
    }
  });

  // Get stored competition results
  app.get("/api/competitions/:competitionId/results", async (c) => {
    try {
      const competitionId = parseInt(c.req.param("competitionId"));
      const scoringType = (c.req.query("scoring_type") as "gross" | "net") || "gross";

      const results = competitionResultsService.getCompetitionResults(competitionId, scoringType);
      const isFinalized = competitionResultsService.isCompetitionFinalized(competitionId);

      return c.json({
        results,
        is_finalized: isFinalized,
      });
    } catch (error: any) {
      return c.json({ error: error.message }, 400);
    }
  });

  // Competition Category Tees routes
  app.get("/api/competitions/:competitionId/category-tees", async (c) => {
    const competitionId = parseInt(c.req.param("competitionId"));
    return await competitionCategoryTeesApi.getByCompetition(competitionId);
  });

  app.put("/api/competitions/:competitionId/category-tees", requireAuth(), async (c) => {
    const user = c.get("user");
    const competitionId = parseInt(c.req.param("competitionId"));
    if (!competitionAdminService.canManageCompetition(competitionId, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await competitionCategoryTeesApi.setForCompetition(
      c.req.raw,
      competitionId
    );
  });

  // ============================================================================
  // Casual Games Routes
  // ============================================================================

  // Games
  app.post("/api/games", requireAuth(), async (c) => {
    const user = c.get("user");
    return await gamesApi.create(c.req.raw, user!.id);
  });

  app.get("/api/games/my", requireAuth(), async (c) => {
    const user = c.get("user");
    return await gamesApi.findMyGames(user!.id);
  });

  app.get("/api/games/:id", requireAuth(), async (c) => {
    const gameId = parseInt(c.req.param("id"));
    const user = c.get("user");
    const game = gameService.findById(gameId);
    if (!game) {
      return c.json({ error: "Game not found" }, 404);
    }
    if (!gameService.canUserModifyGame(gameId, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await gamesApi.findById(gameId);
  });

  app.put("/api/games/:id", requireAuth(), async (c) => {
    const gameId = parseInt(c.req.param("id"));
    const user = c.get("user");
    if (!gameService.canUserModifyGame(gameId, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await gamesApi.update(c.req.raw, gameId, user!.id);
  });

  app.put("/api/games/:id/status", requireAuth(), async (c) => {
    const gameId = parseInt(c.req.param("id"));
    const user = c.get("user");
    if (!gameService.canUserModifyGame(gameId, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await gamesApi.updateStatus(c.req.raw, gameId, user!.id);
  });

  app.delete("/api/games/:id", requireAuth(), async (c) => {
    const gameId = parseInt(c.req.param("id"));
    const user = c.get("user");
    if (!gameService.canUserModifyGame(gameId, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await gamesApi.deleteGame(gameId, user!.id);
  });

  app.post("/api/games/:id/leave", requireAuth(), async (c) => {
    const gameId = parseInt(c.req.param("id"));
    const user = c.get("user");
    if (!gameService.canUserModifyGame(gameId, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await gamesApi.leaveGame(gameId, user!.id);
  });

  // Game Players
  app.post("/api/games/:id/players", requireAuth(), async (c) => {
    const gameId = parseInt(c.req.param("id"));
    const user = c.get("user");
    if (!gameService.canUserModifyGame(gameId, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await gamesApi.addPlayer(c.req.raw, gameId, user!.id);
  });

  app.delete("/api/games/:id/players/:playerId", requireAuth(), async (c) => {
    const gameId = parseInt(c.req.param("id"));
    const playerId = parseInt(c.req.param("playerId"));
    const user = c.get("user");
    if (!gameService.canUserModifyGame(gameId, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await gamesApi.removePlayer(gameId, playerId, user!.id);
  });

  app.put("/api/games/:id/players/:playerId/tee", requireAuth(), async (c) => {
    const gameId = parseInt(c.req.param("id"));
    const playerId = parseInt(c.req.param("playerId"));
    const user = c.get("user");
    if (!gameService.canUserModifyGame(gameId, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await gamesApi.assignTee(c.req.raw, gameId, playerId, user!.id);
  });

  app.get("/api/games/:id/players", requireAuth(), async (c) => {
    const gameId = parseInt(c.req.param("id"));
    const user = c.get("user");
    if (!gameService.canUserModifyGame(gameId, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await gamesApi.getPlayers(gameId);
  });

  // Game Groups
  app.post("/api/games/:id/groups", requireAuth(), async (c) => {
    const gameId = parseInt(c.req.param("id"));
    const user = c.get("user");
    if (!gameService.canUserModifyGame(gameId, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await gamesApi.createGroup(c.req.raw, gameId, user!.id);
  });

  app.put("/api/games/:id/groups/:groupId/members", requireAuth(), async (c) => {
    const gameId = parseInt(c.req.param("id"));
    const groupId = parseInt(c.req.param("groupId"));
    const user = c.get("user");
    const groupGameId = gameGroupService.getGameIdByGroupId(groupId);
    if (!groupGameId) {
      return c.json({ error: "Group not found" }, 404);
    }
    if (groupGameId !== gameId) {
      return c.json({ error: "Group not found" }, 404);
    }
    if (!gameService.canUserModifyGame(groupGameId, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await gamesApi.setGroupMembers(c.req.raw, groupId, user!.id);
  });

  app.delete("/api/games/:id/groups/:groupId", requireAuth(), async (c) => {
    const gameId = parseInt(c.req.param("id"));
    const groupId = parseInt(c.req.param("groupId"));
    const user = c.get("user");
    const groupGameId = gameGroupService.getGameIdByGroupId(groupId);
    if (!groupGameId) {
      return c.json({ error: "Group not found" }, 404);
    }
    if (groupGameId !== gameId) {
      return c.json({ error: "Group not found" }, 404);
    }
    if (!gameService.canUserModifyGame(groupGameId, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await gamesApi.deleteGroup(groupId, user!.id);
  });

  app.get("/api/games/:id/groups", requireAuth(), async (c) => {
    const gameId = parseInt(c.req.param("id"));
    const user = c.get("user");
    if (!gameService.canUserModifyGame(gameId, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await gamesApi.getGroups(gameId);
  });

  app.get("/api/games/:id/groups/:groupId/scores", requireAuth(), async (c) => {
    const gameId = parseInt(c.req.param("id"));
    const groupId = parseInt(c.req.param("groupId"));
    const user = c.get("user");
    const groupGameId = gameGroupService.getGameIdByGroupId(groupId);
    if (!groupGameId) {
      return c.json({ error: "Group not found" }, 404);
    }
    if (groupGameId !== gameId) {
      return c.json({ error: "Group not found" }, 404);
    }
    if (!gameService.canUserModifyGame(groupGameId, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await gamesApi.getGroupScores(groupId);
  });

  // Game Leaderboard
  app.get("/api/games/:id/leaderboard", requireAuth(), async (c) => {
    const gameId = parseInt(c.req.param("id"));
    const user = c.get("user");
    if (!gameService.canUserModifyGame(gameId, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await gamesApi.getLeaderboard(gameId);
  });

  // Game Scores
  app.put("/api/game-scores/:memberId/hole/:hole", requireAuth(), async (c) => {
    const memberId = parseInt(c.req.param("memberId"));
    const hole = parseInt(c.req.param("hole"));
    const user = c.get("user");
    const gameId = gameScoreService.getGameIdByMemberId(memberId);
    if (!gameId) {
      return c.json({ error: "Group member not found" }, 404);
    }
    if (!gameService.canUserModifyGame(gameId, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await gameScoresApi.updateScore(c.req.raw, memberId, hole);
  });

  app.post("/api/game-scores/:memberId/lock", requireAuth(), async (c) => {
    const memberId = parseInt(c.req.param("memberId"));
    const user = c.get("user");
    const gameId = gameScoreService.getGameIdByMemberId(memberId);
    if (!gameId) {
      return c.json({ error: "Group member not found" }, 404);
    }
    if (!gameService.canUserModifyGame(gameId, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await gameScoresApi.lockScore(memberId);
  });

  app.post("/api/game-scores/:memberId/unlock", requireAuth(), async (c) => {
    const memberId = parseInt(c.req.param("memberId"));
    const user = c.get("user");
    const gameId = gameScoreService.getGameIdByMemberId(memberId);
    if (!gameId) {
      return c.json({ error: "Group member not found" }, 404);
    }
    if (!gameService.canUserModifyGame(gameId, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await gameScoresApi.unlockScore(memberId, user!.id);
  });

  // TeeTime routes
  app.post("/api/competitions/:competitionId/tee-times", async (c) => {
    const competitionId = parseInt(c.req.param("competitionId"));
    const competition = await competitionService.findById(competitionId);
    if (!competition) {
      return c.json({ error: "Competition not found" }, 404);
    }
    // Self-organize competitions let anyone with the link build groups (no login).
    if (!competition.self_organize) {
      const user = c.get("user");
      if (!user) {
        return c.json({ error: "Authentication required" }, 401);
      }
      if (!competitionAdminService.canManageCompetition(competitionId, user.id)) {
        return c.json({ error: "Forbidden" }, 403);
      }
    }
    return await teeTimesApi.createForCompetition(c.req.raw, competitionId);
  });

  app.get("/api/competitions/:competitionId/tee-times", async (c) => {
    const competitionId = parseInt(c.req.param("competitionId"));
    return await teeTimesApi.findAllForCompetition(competitionId);
  });

  // Competition Admin endpoints
  app.get("/api/competitions/:id/admins", requireAuth(), async (c) => {
    const user = c.get("user");
    const id = parseInt(c.req.param("id"));

    // Check if user can manage competition (anyone who can manage can view admins)
    if (!competitionAdminService.canManageCompetition(id, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }

    try {
      const admins = competitionAdminService.getCompetitionAdmins(id);
      return c.json(admins);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Internal server error";
      return c.json({ error: message }, 500);
    }
  });

  app.post("/api/competitions/:id/admins", requireAuth(), async (c) => {
    const user = c.get("user");
    const id = parseInt(c.req.param("id"));

    // Check if user can manage competition admins (more restrictive)
    if (!competitionAdminService.canManageCompetitionAdmins(id, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }

    try {
      const body = await c.req.json();
      if (!body.userId) {
        return c.json({ error: "User ID is required" }, 400);
      }
      const admin = competitionAdminService.addCompetitionAdmin(id, body.userId);
      return c.json(admin, 201);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Internal server error";
      return c.json({ error: message }, 400);
    }
  });

  app.delete(
    "/api/competitions/:id/admins/:userId",
    requireAuth(),
    async (c) => {
      const user = c.get("user");
      const id = parseInt(c.req.param("id"));
      const userId = parseInt(c.req.param("userId"));

      // Check if user can manage competition admins (more restrictive)
      if (!competitionAdminService.canManageCompetitionAdmins(id, user!.id)) {
        return c.json({ error: "Forbidden" }, 403);
      }

      try {
        competitionAdminService.removeCompetitionAdmin(id, userId);
        return c.json({ success: true });
      } catch (error: unknown) {
        const message =
          error instanceof Error ? error.message : "Internal server error";
        return c.json({ error: message }, 400);
      }
    }
  );

  app.get("/api/tee-times/:id", async (c) => {
    const id = parseInt(c.req.param("id"));
    return await teeTimesApi.findByIdWithParticipants(c.req.raw, id);
  });

  app.put("/api/tee-times/:id", requireAuth(), async (c) => {
    const user = c.get("user");
    const id = parseInt(c.req.param("id"));
    const teeTime = await teeTimeService.findById(id);
    if (!teeTime) {
      return c.json({ error: "Tee time not found" }, 404);
    }
    if (!competitionAdminService.canManageCompetition(teeTime.competition_id, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await teeTimesApi.update(c.req.raw, id);
  });

  app.delete("/api/tee-times/:id", requireAuth(), async (c) => {
    const user = c.get("user");
    const id = parseInt(c.req.param("id"));
    const teeTime = await teeTimeService.findById(id);
    if (!teeTime) {
      return c.json({ error: "Tee time not found" }, 404);
    }
    if (!competitionAdminService.canManageCompetition(teeTime.competition_id, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await teeTimesApi.delete(id);
  });

  app.put("/api/tee-times/:id/participants/order", requireAuth(), async (c) => {
    const user = c.get("user");
    const id = parseInt(c.req.param("id"));
    const teeTime = await teeTimeService.findById(id);
    if (!teeTime) {
      return c.json({ error: "Tee time not found" }, 404);
    }
    if (!competitionAdminService.canManageCompetition(teeTime.competition_id, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await teeTimesApi.updateParticipantsOrder(c.req.raw, id);
  });

  // Participant routes
  // Allows admin OR any caller when competition.self_organize is true.
  app.post("/api/participants", async (c) => {
    const body = await c.req.raw.clone().json();
    const teeTimeId = body?.tee_time_id;
    if (!teeTimeId) {
      return c.json({ error: "Tee time is required" }, 400);
    }
    const teeTime = await teeTimeService.findById(teeTimeId);
    if (!teeTime) {
      return c.json({ error: "Tee time not found" }, 404);
    }
    const competition = await competitionService.findById(teeTime.competition_id);
    if (!competition?.self_organize) {
      const user = c.get("user");
      if (!user) {
        return c.json({ error: "Authentication required" }, 401);
      }
      if (!competitionAdminService.canManageCompetition(teeTime.competition_id, user.id)) {
        return c.json({ error: "Forbidden" }, 403);
      }
    }
    return await participantsApi.create(c.req.raw);
  });

  app.get("/api/participants", async (c) => {
    return await participantsApi.findAll();
  });

  app.get("/api/participants/:id", async (c) => {
    const id = parseInt(c.req.param("id"));
    return await participantsApi.findById(c.req.raw, id);
  });

  // Name edits stay open for the player scoring flow. Handicap fields need
  // an admin of the competition, with the same self-organize rule as delete.
  app.put("/api/participants/:id", async (c) => {
    const id = parseInt(c.req.param("id"));
    const body = await c.req.raw.clone().json().catch(() => ({}));
    const touchesHandicap =
      body !== null &&
      typeof body === "object" &&
      ("handicap_index" in body || "doped_handicap" in body);
    if (touchesHandicap) {
      const participant = await participantService.findById(id);
      if (!participant) {
        return c.json({ error: "Participant not found" }, 404);
      }
      const teeTime = await teeTimeService.findById(participant.tee_time_id);
      if (!teeTime) {
        return c.json({ error: "Tee time not found" }, 404);
      }
      const competition = await competitionService.findById(teeTime.competition_id);
      if (!competition?.self_organize) {
        const user = c.get("user");
        if (!user) {
          return c.json({ error: "Authentication required" }, 401);
        }
        if (!competitionAdminService.canManageCompetition(teeTime.competition_id, user.id)) {
          return c.json({ error: "Forbidden" }, 403);
        }
      }
    }
    return await participantsApi.update(c.req.raw, id);
  });

  app.delete("/api/participants/:id", async (c) => {
    const id = parseInt(c.req.param("id"));
    const participant = await participantService.findById(id);
    if (!participant) {
      return c.json({ error: "Participant not found" }, 404);
    }
    const teeTime = await teeTimeService.findById(participant.tee_time_id);
    if (!teeTime) {
      return c.json({ error: "Tee time not found" }, 404);
    }
    const competition = await competitionService.findById(teeTime.competition_id);
    if (!competition?.self_organize) {
      const user = c.get("user");
      if (!user) {
        return c.json({ error: "Authentication required" }, 401);
      }
      if (!competitionAdminService.canManageCompetition(teeTime.competition_id, user.id)) {
        return c.json({ error: "Forbidden" }, 403);
      }
    }
    return await participantsApi.delete(id);
  });

  // Competition guest pool routes
  // Guests are organised into groups like enrolled players but never earn
  // tour points. Mutations allowed for admin OR anyone when self_organize.
  const ensureCanManageGuests = async (
    c: Context,
    competitionId: number
  ): Promise<Response | null> => {
    const competition = await competitionService.findById(competitionId);
    if (!competition) {
      return c.json({ error: "Competition not found" }, 404);
    }
    if (!competition.self_organize) {
      const user = c.get("user");
      if (!user) {
        return c.json({ error: "Authentication required" }, 401);
      }
      if (!competitionAdminService.canManageCompetition(competitionId, user.id)) {
        return c.json({ error: "Forbidden" }, 403);
      }
    }
    return null;
  };

  app.get("/api/competitions/:competitionId/guests", async (c) => {
    const competitionId = parseInt(c.req.param("competitionId"));
    const guests = competitionGuestService.findAllForCompetition(competitionId);
    return c.json(guests);
  });

  app.post("/api/competitions/:competitionId/guests", async (c) => {
    const competitionId = parseInt(c.req.param("competitionId"));
    const denied = await ensureCanManageGuests(c, competitionId);
    if (denied) return denied;
    try {
      const body = (await c.req.raw.json()) as CreateCompetitionGuestDto;
      const guest = competitionGuestService.create(competitionId, body);
      return c.json(guest, 201);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to create guest";
      return c.json({ error: message }, 400);
    }
  });

  app.delete(
    "/api/competitions/:competitionId/guests/:guestId",
    async (c) => {
      const competitionId = parseInt(c.req.param("competitionId"));
      const guestId = parseInt(c.req.param("guestId"));
      const denied = await ensureCanManageGuests(c, competitionId);
      if (denied) return denied;
      try {
        const guest = competitionGuestService.findById(guestId);
        if (!guest || guest.competition_id !== competitionId) {
          return c.json({ error: "Guest not found" }, 404);
        }
        competitionGuestService.delete(guestId);
        return c.body(null, 204);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to delete guest";
        return c.json({ error: message }, 400);
      }
    }
  );

  app.put("/api/participants/:id/score", async (c) => {
    const id = parseInt(c.req.param("id"));
    return await participantsApi.updateScore(c.req.raw, id);
  });

  app.put("/api/participants/:id/manual-score", async (c) => {
    const id = parseInt(c.req.param("id"));
    return await participantsApi.updateManualScore(c.req.raw, id);
  });

  app.post("/api/participants/:id/lock", async (c) => {
    const id = parseInt(c.req.param("id"));
    return await participantsApi.lock(c.req.raw, id);
  });

  app.post("/api/participants/:id/unlock", async (c) => {
    const id = parseInt(c.req.param("id"));
    return await participantsApi.unlock(c.req.raw, id);
  });

  // Admin participant actions (require authentication)
  app.post("/api/participants/:id/admin/dq", requireAuth(), async (c) => {
    const id = parseInt(c.req.param("id"));
    const user = c.get("user");
    if (!user) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const participant = await participantService.findById(id);
    if (!participant) {
      return c.json({ error: "Participant not found" }, 404);
    }
    const teeTime = await teeTimeService.findById(participant.tee_time_id);
    if (!teeTime) {
      return c.json({ error: "Tee time not found" }, 404);
    }
    if (!competitionAdminService.canManageCompetition(teeTime.competition_id, user.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await participantsApi.adminSetDQ(c.req.raw, id, user.id);
  });

  app.post("/api/participants/:id/admin/score", requireAuth(), async (c) => {
    const id = parseInt(c.req.param("id"));
    const user = c.get("user");
    if (!user) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const participant = await participantService.findById(id);
    if (!participant) {
      return c.json({ error: "Participant not found" }, 404);
    }
    const teeTime = await teeTimeService.findById(participant.tee_time_id);
    if (!teeTime) {
      return c.json({ error: "Tee time not found" }, 404);
    }
    if (!competitionAdminService.canManageCompetition(teeTime.competition_id, user.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await participantsApi.adminUpdateScore(c.req.raw, id, user.id);
  });

  // Participant Players routes (linked player accounts)
  // GET /api/participants/:id/players - Get all linked players for a participant
  app.get("/api/participants/:id/players", async (c) => {
    try {
      const id = parseInt(c.req.param("id"));
      const linkedPlayers = participantPlayersService.getLinkedPlayers(id);
      return c.json(linkedPlayers);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Internal server error";
      const status = message === "Participant not found" ? 404 : 500;
      return c.json({ error: message }, status);
    }
  });

  // POST /api/participants/:id/players - Link a player to a participant
  app.post("/api/participants/:id/players", requireAuth(), async (c) => {
    try {
      const user = c.get("user");
      const id = parseInt(c.req.param("id"));

      // Get participant to check authorization
      const participant = await participantService.findById(id);
      if (!participant) {
        return c.json({ error: "Participant not found" }, 404);
      }

      const teeTime = await teeTimeService.findById(participant.tee_time_id);
      if (!teeTime) {
        return c.json({ error: "Tee time not found" }, 404);
      }

      // Check if user can manage the competition
      if (!competitionAdminService.canManageCompetition(teeTime.competition_id, user!.id)) {
        return c.json({ error: "Forbidden" }, 403);
      }

      const body = await c.req.json();
      if (!body.player_id) {
        return c.json({ error: "player_id is required" }, 400);
      }

      const linkedPlayer = participantPlayersService.linkPlayer(id, body.player_id);
      return c.json(linkedPlayer, 201);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Internal server error";
      const status =
        message === "Participant not found" || message === "Player not found"
          ? 404
          : message === "Player is already linked to this participant"
          ? 409
          : 400;
      return c.json({ error: message }, status);
    }
  });

  // DELETE /api/participants/:id/players/:playerId - Unlink a player from a participant
  app.delete("/api/participants/:id/players/:playerId", requireAuth(), async (c) => {
    try {
      const user = c.get("user");
      const id = parseInt(c.req.param("id"));
      const playerId = parseInt(c.req.param("playerId"));

      // Get participant to check authorization
      const participant = await participantService.findById(id);
      if (!participant) {
        return c.json({ error: "Participant not found" }, 404);
      }

      const teeTime = await teeTimeService.findById(participant.tee_time_id);
      if (!teeTime) {
        return c.json({ error: "Tee time not found" }, 404);
      }

      // Check if user can manage the competition
      if (!competitionAdminService.canManageCompetition(teeTime.competition_id, user!.id)) {
        return c.json({ error: "Forbidden" }, 403);
      }

      participantPlayersService.unlinkPlayer(id, playerId);
      return c.json({ success: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Internal server error";
      const status =
        message === "Participant not found" || message === "Player is not linked to this participant"
          ? 404
          : 400;
      return c.json({ error: message }, status);
    }
  });

  // Series routes
  app.post("/api/series", requireRole("ORGANIZER", "SUPER_ADMIN"), async (c) => {
    const user = c.get("user");
    try {
      const data = await c.req.json();
      const series = await seriesService.create(data, user!.id);
      return c.json(series, 201);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Internal server error";
      return c.json({ error: message }, 400);
    }
  });

  app.get("/api/series", async (c) => {
    const user = c.get("user");
    try {
      // SUPER_ADMIN sees all, others see owned/admin series
      if (user?.role === "SUPER_ADMIN") {
        const series = await seriesService.findAll();
        return c.json(series);
      } else if (user) {
        const series = await seriesService.findForUser(user.id);
        return c.json(series);
      } else {
        // Unauthenticated: return public series only
        const series = await seriesService.findPublic();
        return c.json(series);
      }
    } catch (error: unknown) {
      return c.json({ error: "Internal server error" }, 500);
    }
  });

  app.get("/api/series/public", async (c) => {
    return await seriesApi.findPublic();
  });

  app.get("/api/series/:id", async (c) => {
    const id = parseInt(c.req.param("id"));
    return await seriesApi.findById(c.req.raw, id);
  });

  app.put("/api/series/:id", requireAuth(), async (c) => {
    const user = c.get("user");
    const id = parseInt(c.req.param("id"));

    // Check if user can manage series
    if (!seriesAdminService.canManageSeries(id, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }

    return await seriesApi.update(c.req.raw, id);
  });

  app.delete("/api/series/:id", requireAuth(), async (c) => {
    const user = c.get("user");
    const id = parseInt(c.req.param("id"));

    // Only owner or SUPER_ADMIN can delete
    if (!seriesAdminService.canManageSeriesAdmins(id, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }

    return await seriesApi.delete(id);
  });

  app.get("/api/series/:id/competitions", async (c) => {
    const id = parseInt(c.req.param("id"));
    return await seriesApi.getCompetitions(id);
  });

  app.get("/api/series/:id/teams", async (c) => {
    const id = parseInt(c.req.param("id"));
    return await seriesApi.getTeams(id);
  });

  app.get("/api/series/:id/standings", async (c) => {
    const id = parseInt(c.req.param("id"));
    return await seriesApi.getStandings(id);
  });

  // Team management - SUPER_ADMIN only
  app.post("/api/series/:id/teams/:teamId", requireAuth(), async (c) => {
    const user = c.get("user");
    if (user!.role !== "SUPER_ADMIN") {
      return c.json({ error: "Forbidden - only SUPER_ADMIN can manage teams" }, 403);
    }
    const seriesId = parseInt(c.req.param("id"));
    const teamId = parseInt(c.req.param("teamId"));
    return await seriesApi.addTeam(seriesId, teamId);
  });

  app.delete("/api/series/:id/teams/:teamId", requireAuth(), async (c) => {
    const user = c.get("user");
    if (user!.role !== "SUPER_ADMIN") {
      return c.json({ error: "Forbidden - only SUPER_ADMIN can manage teams" }, 403);
    }
    const seriesId = parseInt(c.req.param("id"));
    const teamId = parseInt(c.req.param("teamId"));
    return await seriesApi.removeTeam(seriesId, teamId);
  });

  app.get("/api/series/:id/available-teams", async (c) => {
    const id = parseInt(c.req.param("id"));
    return await seriesApi.getAvailableTeams(id);
  });

  // Series Admin endpoints
  app.get("/api/series/:id/admins", requireAuth(), async (c) => {
    const user = c.get("user");
    const id = parseInt(c.req.param("id"));

    // Check if user can manage series (anyone who can manage can view admins)
    if (!seriesAdminService.canManageSeries(id, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }

    try {
      const admins = seriesAdminService.getSeriesAdmins(id);
      return c.json(admins);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Internal server error";
      return c.json({ error: message }, 500);
    }
  });

  app.post("/api/series/:id/admins", requireAuth(), async (c) => {
    const user = c.get("user");
    const id = parseInt(c.req.param("id"));

    // Check if user can manage series admins (more restrictive)
    if (!seriesAdminService.canManageSeriesAdmins(id, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }

    try {
      const body = await c.req.json();
      if (!body.userId) {
        return c.json({ error: "User ID is required" }, 400);
      }
      const admin = seriesAdminService.addSeriesAdmin(id, body.userId);
      return c.json(admin, 201);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Internal server error";
      return c.json({ error: message }, 400);
    }
  });

  app.delete("/api/series/:id/admins/:userId", requireAuth(), async (c) => {
    const user = c.get("user");
    const id = parseInt(c.req.param("id"));
    const userId = parseInt(c.req.param("userId"));

    // Check if user can manage series admins (more restrictive)
    if (!seriesAdminService.canManageSeriesAdmins(id, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }

    try {
      seriesAdminService.removeSeriesAdmin(id, userId);
      return c.json({ success: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Internal server error";
      return c.json({ error: message }, 400);
    }
  });

  // Document routes
  app.post("/api/documents", requireAuth(), async (c) => {
    const user = c.get("user");
    const body = await c.req.raw.clone().json();
    const seriesId = body?.series_id;
    if (!seriesId) {
      return c.json({ error: "Series ID is required" }, 400);
    }
    if (!seriesAdminService.canManageSeries(seriesId, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await documentsApi.create(c.req.raw);
  });

  app.get("/api/documents", async (c) => {
    return await documentsApi.findAll();
  });

  app.get("/api/documents/:id", async (c) => {
    const id = parseInt(c.req.param("id"));
    return await documentsApi.findById(c.req.raw, id);
  });

  app.put("/api/documents/:id", requireAuth(), async (c) => {
    const user = c.get("user");
    const id = parseInt(c.req.param("id"));
    const document = await documentService.findById(id);
    if (!document) {
      return c.json({ error: "Document not found" }, 404);
    }
    if (!seriesAdminService.canManageSeries(document.series_id, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await documentsApi.update(c.req.raw, id);
  });

  app.delete("/api/documents/:id", requireAuth(), async (c) => {
    const user = c.get("user");
    const id = parseInt(c.req.param("id"));
    const document = await documentService.findById(id);
    if (!document) {
      return c.json({ error: "Document not found" }, 404);
    }
    if (!seriesAdminService.canManageSeries(document.series_id, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await documentsApi.delete(id);
  });

  app.post("/api/series/:seriesId/documents", requireAuth(), async (c) => {
    const user = c.get("user");
    const seriesId = parseInt(c.req.param("seriesId"));
    if (!seriesAdminService.canManageSeries(seriesId, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await documentsApi.createForSeries(c.req.raw, seriesId);
  });

  app.get("/api/series/:seriesId/documents", async (c) => {
    const seriesId = parseInt(c.req.param("seriesId"));
    return await documentsApi.findBySeriesId(seriesId);
  });

  app.put("/api/series/:seriesId/documents/:documentId", requireAuth(), async (c) => {
    const user = c.get("user");
    const seriesId = parseInt(c.req.param("seriesId"));
    const documentId = parseInt(c.req.param("documentId"));
    if (!seriesAdminService.canManageSeries(seriesId, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await documentsApi.updateForSeries(c.req.raw, seriesId, documentId);
  });

  app.delete("/api/series/:seriesId/documents/:documentId", requireAuth(), async (c) => {
    const user = c.get("user");
    const seriesId = parseInt(c.req.param("seriesId"));
    const documentId = parseInt(c.req.param("documentId"));
    if (!seriesAdminService.canManageSeries(seriesId, user!.id)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    return await documentsApi.deleteForSeries(seriesId, documentId);
  });

  app.get("/api/series/:seriesId/documents/types", async (c) => {
    const seriesId = parseInt(c.req.param("seriesId"));
    return await documentsApi.getDocumentTypes(seriesId);
  });

  app.get("/api/series/:seriesId/documents/type/:type", async (c) => {
    const seriesId = parseInt(c.req.param("seriesId"));
    const type = c.req.param("type");
    return await documentsApi.findBySeriesIdAndType(seriesId, type);
  });

  // Static file serving - UPDATED WITH CACHING AND COMPRESSION
  app.get("*", async (c) => {
    const assetPath = new URL(c.req.url).pathname;

    // Don't try to serve API routes as static files
    if (assetPath.startsWith("/api/")) {
      return c.text("Not Found", 404);
    }

    const filePath = `frontend_dist${
      assetPath === "/" ? "/index.html" : assetPath
    }`;

    const file = Bun.file(filePath);
    if (await file.exists()) {
      const headers = new Headers();

      // Check if client accepts gzip
      const acceptEncoding = c.req.header("Accept-Encoding") || "";
      const supportsGzip = acceptEncoding.includes("gzip");

      // Set Content-Type from Bun's auto-detection (handles all file types correctly)
      // This is more reliable than manual extension checking
      if (file.type) {
        headers.set("Content-Type", file.type);
      }

      // Smart Caching Logic - Updated regex to match Vite's hash patterns
      if (
        assetPath.match(
          /assets\/.*-[a-zA-Z0-9_-]+\.(js|css|png|jpg|jpeg|svg|woff|woff2)$/
        )
      ) {
        // Asset has a hash (Vite pattern: filename-HASH.ext), cache it for a long time
        headers.set("Cache-Control", "public, max-age=31536000, immutable");
      } else if (assetPath.endsWith("index.html")) {
        // index.html should always be re-validated
        headers.set("Cache-Control", "no-cache, no-store, must-revalidate");
      } else {
        // Other files can be cached for a short time
        headers.set("Cache-Control", "public, max-age=3600");
      }

      // Apply gzip compression ONLY for text-based static files
      if (
        supportsGzip &&
        (filePath.endsWith(".js") ||
          filePath.endsWith(".css") ||
          filePath.endsWith(".html") ||
          filePath.endsWith(".svg"))
      ) {
        try {
          const fileContent = await file.arrayBuffer();
          const compressed = Bun.gzipSync(new Uint8Array(fileContent));
          headers.set("Content-Encoding", "gzip");
          headers.set("Content-Length", compressed.length.toString());
          return new Response(compressed, { headers });
        } catch (error) {
          console.error("Compression failed for", assetPath, error);
          // Fall back to uncompressed
        }
      }

      return new Response(file, { headers });
    }

    // SPA Fallback: serve index.html for any other route (but not API routes)
    const indexFile = Bun.file("frontend_dist/index.html");
    if (await indexFile.exists()) {
      const headers = new Headers({
        "Content-Type": "text/html",
        "Cache-Control": "no-cache, no-store, must-revalidate",
      });

      // Compress index.html if client supports it
      const acceptEncoding = c.req.header("Accept-Encoding") || "";
      if (acceptEncoding.includes("gzip")) {
        try {
          const fileContent = await indexFile.arrayBuffer();
          const compressed = Bun.gzipSync(new Uint8Array(fileContent));
          headers.set("Content-Encoding", "gzip");
          headers.set("Content-Length", compressed.length.toString());
          return new Response(compressed, { headers });
        } catch (error) {
          console.error("Compression failed for index.html", error);
        }
      }

      return new Response(indexFile, { headers });
    }

    return c.text("Not Found", 404);
  });

  return app;
}
