package routes

import (
	"database/sql"
	"net/http"

	"mentor-mentee-backend/controllers"
	"mentor-mentee-backend/middleware"
	"mentor-mentee-backend/utils"

	"github.com/gin-gonic/gin"
)

// registerCRUDSection wires GET (list + detail), POST, PUT, and DELETE for a writable dossier section.
func registerCRUDSection(
	group *gin.RouterGroup,
	slug string,
	list gin.HandlerFunc,
	getOne gin.HandlerFunc,
	create gin.HandlerFunc,
	update gin.HandlerFunc,
	del gin.HandlerFunc,
) {
	group.GET("/"+slug, list)
	group.GET("/"+slug+"/:id", getOne)
	group.POST("/"+slug, create)
	group.PUT("/"+slug+"/:id", update)
	group.DELETE("/"+slug+"/:id", del)
}

// SetupRouter registers global middleware and API routes on a Gin engine.
func SetupRouter(db *sql.DB) *gin.Engine {
	router := gin.Default()
	router.Use(middleware.CORSMiddleware())
	router.Static("/uploads", "./uploads")

	// Health check endpoint.
	router.GET("/health", func(c *gin.Context) {
		if err := db.Ping(); err != nil {
			utils.JSONError(c, http.StatusServiceUnavailable, "Database connection failed")
			return
		}

		utils.JSONSuccess(c, http.StatusOK, "Mentor-Mentee API is running", gin.H{
			"status":   "ok",
			"database": "connected",
		})
	})

	// Controllers.
	authController := controllers.NewAuthController(db)
	mentorController := controllers.NewMentorController(db)
	studentController := controllers.NewStudentController(db)
	studentPortalController := controllers.NewStudentPortalController(db)
	adminController := controllers.NewAdminController(db)
	dossierController := controllers.NewDossierController(db)

	// Public and authenticated user routes.
	authGroup := router.Group("/auth")
	{
		authGroup.POST("/login", authController.Login)
		authGroup.POST("/google", authController.GoogleLogin)
		authGroup.GET("/me", middleware.AuthMiddleware(), authController.Me)
	}

	// Mentor profile routes.
	mentorsGroup := router.Group("/mentors")
	mentorsGroup.Use(middleware.AuthMiddleware(), middleware.RequireRoles("mentor"))
	{
		mentorsGroup.GET("/me", mentorController.GetMyProfile)
		mentorsGroup.PUT("/me", mentorController.UpdateMyProfile)
	}

	// Admin mapping and directory routes.
	adminGroup := router.Group("/admin")
	adminGroup.Use(middleware.AuthMiddleware(), middleware.RequireRoles("admin"))
	{
		adminGroup.GET("/dashboard", adminController.GetDashboard)
		adminGroup.GET("/mentor-mentee", adminController.ListMappings)
		adminGroup.POST("/mentor-mentee", adminController.CreateMapping)
		adminGroup.POST("/mentor-mentee/bulk", adminController.BulkCreateMappings)
		adminGroup.PUT("/mentor-mentee/:id", adminController.UpdateMapping)
		adminGroup.DELETE("/mentor-mentee/:id", adminController.DeleteMapping)
		adminGroup.GET("/mentors", adminController.ListMentors)
		adminGroup.GET("/students", adminController.ListStudents)
		adminGroup.GET("/students/filters", adminController.GetStudentFilters)
	}

	// Read-only Student Portal routes.
	// Students can only access GET requests.
	studentGroup := router.Group("/student")
	studentGroup.Use(
		middleware.AuthMiddleware(),
		middleware.RequireRoles("student"),
		func(c *gin.Context) {
			if c.Request.Method != http.MethodGet {
				utils.JSONError(
					c,
					http.StatusForbidden,
					"Read-only access: students cannot modify records",
				)
				c.Abort()
				return
			}
			c.Next()
		},
	)

	{
		studentGroup.GET("/dashboard", studentPortalController.GetDashboard)
		studentGroup.GET("/me", studentPortalController.GetMyProfile)
		studentGroup.GET("/academic-progress", studentPortalController.GetAcademicProgress)
		studentGroup.GET("/achievements", studentPortalController.GetAchievements)

		// // TEMPORARY TEST ROUTE: AUTH-08 read-only access test.
		// studentGroup.POST("/achievements", func(c *gin.Context) {
		// 	c.JSON(http.StatusOK, gin.H{
		// 		"message": "This should never execute",
		// 	})
		// })

		studentGroup.GET("/career-goals", studentPortalController.GetCareerGoals)
		studentGroup.GET("/development-plan", studentPortalController.GetDevelopmentPlan)
		studentGroup.GET("/mentor", studentPortalController.GetMyMentor)
	}

	// Mentor and Mentee routes.
	mentorGroup := router.Group("/mentor")
	mentorGroup.Use(
		middleware.AuthMiddleware(),
		middleware.RequireRoles("mentor", "admin"),
	)

	{
		mentorGroup.GET(
			"/dashboard",
			middleware.RequireRoles("mentor"),
			mentorController.GetDashboard,
		)
		mentorGroup.GET("/mentees", studentController.ListMentees)

		// Every route under /mentor/mentees/:studentId enforces IDOR ownership verification.
		studentDossier := mentorGroup.Group("/mentees/:studentId")
		studentDossier.Use(middleware.RequireStudentAccess(db))
		{
			studentDossier.GET("", studentController.GetStudentProfile)
			studentDossier.POST("/photo", studentController.UploadStudentPhoto)
			studentDossier.DELETE("/photo", studentController.DeleteStudentPhoto)

			// Academic Read and Mentor Remark sections.
			studentDossier.GET("/attendance", dossierController.ListAttendance)
			studentDossier.GET("/attendance/:id", dossierController.GetAttendance)
			studentDossier.PUT("/attendance/:id", dossierController.UpdateAttendanceRemark)

			studentDossier.GET("/ps-progress", dossierController.ListPSProgress)
			studentDossier.GET("/ps-progress/:id", dossierController.GetPSProgress)
			studentDossier.PUT("/ps-progress/:id", dossierController.UpdatePSRemark)

			studentDossier.GET("/rp-progress", dossierController.ListRPProgress)
			studentDossier.GET("/rp-progress/:id", dossierController.GetRPProgress)
			studentDossier.PUT("/rp-progress/:id", dossierController.UpdateRPNote)

			studentDossier.GET("/periodical-tests", dossierController.ListPeriodicalTests)
			studentDossier.GET("/periodical-tests/:id", dossierController.GetPeriodicalTest)
			studentDossier.PUT("/periodical-tests/:id", dossierController.UpdatePeriodicalTestRemark)

			studentDossier.GET("/semester-results", dossierController.ListSemesterResults)
			studentDossier.GET("/semester-results/:id", dossierController.GetSemesterResult)
			studentDossier.PUT("/semester-results/:id", dossierController.UpdateSemesterResultNote)

			// Six mandatory full-CRUD modules.
			registerCRUDSection(studentDossier, "counselling",
				dossierController.ListCounselling, dossierController.GetCounselling,
				dossierController.CreateCounselling, dossierController.UpdateCounselling, dossierController.DeleteCounselling)

			registerCRUDSection(studentDossier, "parent-communications",
				dossierController.ListParentCommunications, dossierController.GetParentCommunication,
				dossierController.CreateParentCommunication, dossierController.UpdateParentCommunication, dossierController.DeleteParentCommunication)

			registerCRUDSection(studentDossier, "arrears",
				dossierController.ListArrears, dossierController.GetArrear,
				dossierController.CreateArrear, dossierController.UpdateArrear, dossierController.DeleteArrear)

			registerCRUDSection(studentDossier, "meeting-minutes",
				dossierController.ListMeetingMinutes, dossierController.GetMeetingMinute,
				dossierController.CreateMeetingMinute, dossierController.UpdateMeetingMinute, dossierController.DeleteMeetingMinute)

			registerCRUDSection(studentDossier, "career-goals",
				dossierController.ListCareerGoals, dossierController.GetCareerGoal,
				dossierController.CreateCareerGoal, dossierController.UpdateCareerGoal, dossierController.DeleteCareerGoal)

			registerCRUDSection(studentDossier, "development-plan",
				dossierController.ListDevelopmentPlan, dossierController.GetDevelopmentPlanItem,
				dossierController.CreateDevelopmentPlanItem, dossierController.UpdateDevelopmentPlanItem, dossierController.DeleteDevelopmentPlanItem)

			// Workflow and additional dossier modules.
			registerCRUDSection(studentDossier, "slow-learners",
				dossierController.ListSlowLearners, dossierController.GetSlowLearner,
				dossierController.CreateSlowLearner, dossierController.UpdateSlowLearner, dossierController.DeleteSlowLearner)

			registerCRUDSection(studentDossier, "parental-visits",
				dossierController.ListParentalVisits, dossierController.GetParentalVisit,
				dossierController.CreateParentalVisit, dossierController.UpdateParentalVisit, dossierController.DeleteParentalVisit)

			registerCRUDSection(studentDossier, "achievements",
				dossierController.ListAchievements, dossierController.GetAchievement,
				dossierController.CreateAchievement, dossierController.UpdateAchievement, dossierController.DeleteAchievement)

			registerCRUDSection(studentDossier, "internship-placement",
				dossierController.ListInternships, dossierController.GetInternship,
				dossierController.CreateInternship, dossierController.UpdateInternship, dossierController.DeleteInternship)

			registerCRUDSection(studentDossier, "dress-code",
				dossierController.ListDressCode, dossierController.GetDressCode,
				dossierController.CreateDressCode, dossierController.UpdateDressCode, dossierController.DeleteDressCode)

			registerCRUDSection(studentDossier, "discipline",
				dossierController.ListDiscipline, dossierController.GetDiscipline,
				dossierController.CreateDiscipline, dossierController.UpdateDiscipline, dossierController.DeleteDiscipline)

			registerCRUDSection(studentDossier, "scholarships",
				dossierController.ListScholarships, dossierController.GetScholarship,
				dossierController.CreateScholarship, dossierController.UpdateScholarship, dossierController.DeleteScholarship)
		}
	}

	return router
}
