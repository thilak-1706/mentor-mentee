package controllers

import (
	"database/sql"
	"errors"
	"math"
	"net/http"
	"strconv"
	"strings"

	"mentor-mentee-backend/middleware"
	"mentor-mentee-backend/models"
	"mentor-mentee-backend/utils"

	"github.com/gin-gonic/gin"
)

// StudentPortalController handles read-only Student Portal endpoints (/student/*).
// Student identity is ALWAYS extracted from the verified JWT token, never from client params.
type StudentPortalController struct {
	DB *sql.DB
}

// NewStudentPortalController creates a StudentPortalController backed by MySQL.
func NewStudentPortalController(db *sql.DB) *StudentPortalController {
	return &StudentPortalController{DB: db}
}

// getAuthenticatedStudentID reads the student's user ID strictly from JWT context
// and blocks any attempt to pass another student's ID via query parameters (IDOR prevention).
func (spc *StudentPortalController) getAuthenticatedStudentID(c *gin.Context) (uint64, bool) {
	studentID, ok := middleware.GetAuthUserID(c)
	if !ok || studentID == 0 {
		utils.JSONError(c, http.StatusUnauthorized, "Authentication required")
		return 0, false
	}

	// Reject explicit IDOR attempts via query params like ?student_id=5 or ?user_id=5
	for _, key := range []string{"student_id", "studentId", "user_id", "userId", "id"} {
		if raw := strings.TrimSpace(c.Query(key)); raw != "" {
			parsed, err := strconv.ParseUint(raw, 10, 64)
			if err != nil || parsed != studentID {
				utils.JSONError(c, http.StatusForbidden, "Access denied: students can only access their own records")
				return 0, false
			}
		}
	}

	return studentID, true
}

func (spc *StudentPortalController) deriveYearAndSemester(studentID uint64, batch string) (int, int) {
	var maxSem sql.NullInt64
	_ = spc.DB.QueryRow(
		`SELECT MAX(semester) FROM semester_result_analysis WHERE student_user_id = ? AND status = 1`,
		studentID,
	).Scan(&maxSem)

	if maxSem.Valid && maxSem.Int64 > 0 {
		currentSem := int(maxSem.Int64) + 1
		if currentSem > 8 {
			currentSem = 8
		}
		year := (currentSem + 1) / 2
		return year, currentSem
	}

	// Fallback if no semester results exist yet
	if strings.Contains(batch, "2022") {
		return 3, 5
	}
	return 1, 1
}

// GetDashboard returns summary KPIs for the logged-in student.
// GET /student/dashboard
func (spc *StudentPortalController) GetDashboard(c *gin.Context) {
	studentID, ok := spc.getAuthenticatedStudentID(c)
	if !ok {
		return
	}

	var resp models.StudentDashboardResponse
	var regNo, batch, section, mentorName sql.NullString

	err := spc.DB.QueryRow(`
		SELECT
			u.id,
			u.name,
			COALESCE(u.register_no, ''),
			u.dept,
			COALESCE(sp.batch, ''),
			COALESCE(sp.section, ''),
			COALESCE(mentor.name, 'Not Assigned')
		FROM users u
		LEFT JOIN student_profiles sp ON sp.user_id = u.id AND sp.status = 1
		LEFT JOIN mentor_mentee_map m ON m.student_user_id = u.id AND m.status = 1
		LEFT JOIN users mentor ON mentor.id = m.mentor_user_id AND mentor.status = 1
		WHERE u.id = ? AND u.role = 'student' AND u.status = 1
		LIMIT 1
	`, studentID).Scan(
		&resp.StudentID,
		&resp.Name,
		&regNo,
		&resp.Dept,
		&batch,
		&section,
		&mentorName,
	)
	if errors.Is(err, sql.ErrNoRows) {
		utils.JSONError(c, http.StatusNotFound, "Student account not found")
		return
	} else if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load student dashboard")
		return
	}

	resp.RegisterNo = regNo.String
	resp.Batch = batch.String
	resp.Section = section.String
	resp.MentorName = mentorName.String
	resp.Year, resp.Semester = spc.deriveYearAndSemester(studentID, resp.Batch)

	var latestAtt sql.NullFloat64
	_ = spc.DB.QueryRow(`
		SELECT percentage
		FROM attendance_monitoring
		WHERE student_user_id = ? AND status = 1
		ORDER BY year DESC, id DESC
		LIMIT 1
	`, studentID).Scan(&latestAtt)
	if latestAtt.Valid {
		v := latestAtt.Float64
		resp.AttendancePercentage = &v
	}

	var latestCGPA sql.NullFloat64
	_ = spc.DB.QueryRow(`
		SELECT cgpa
		FROM semester_result_analysis
		WHERE student_user_id = ? AND status = 1
		ORDER BY semester DESC, id DESC
		LIMIT 1
	`, studentID).Scan(&latestCGPA)
	if latestCGPA.Valid {
		v := latestCGPA.Float64
		resp.CurrentCGPA = &v
	}

	_ = spc.DB.QueryRow(
		`SELECT COUNT(*) FROM achievements WHERE student_user_id = ? AND status = 1`,
		studentID,
	).Scan(&resp.TotalAchievements)

	_ = spc.DB.QueryRow(
		`SELECT COUNT(*) FROM career_goals WHERE student_user_id = ? AND status = 1 AND goal_status IN ('planned', 'in_progress')`,
		studentID,
	).Scan(&resp.ActiveCareerGoals)

	var avgProgress sql.NullFloat64
	_ = spc.DB.QueryRow(
		`SELECT COUNT(*), AVG(progress_percent) FROM development_plan_items WHERE student_user_id = ? AND status = 1`,
		studentID,
	).Scan(&resp.DevelopmentPlanCount, &avgProgress)
	if avgProgress.Valid {
		resp.DevelopmentPlanProgress = int(math.Round(avgProgress.Float64))
	}

	_ = spc.DB.QueryRow(
		`SELECT COUNT(*) FROM arrear_followups WHERE student_user_id = ? AND status = 1 AND followup_status IN ('open', 'in_progress')`,
		studentID,
	).Scan(&resp.OpenArrearsCount)

	utils.JSONSuccess(c, http.StatusOK, "Student dashboard fetched", resp)
}

// GetMyProfile returns read-only profile details for the logged-in student.
// GET /student/me
func (spc *StudentPortalController) GetMyProfile(c *gin.Context) {
	studentID, ok := spc.getAuthenticatedStudentID(c)
	if !ok {
		return
	}

	var profile models.StudentSelfProfileResponse
	var phone, batch, section, parentName, parentPhone, address, bloodGroup, mentorName, academicYear sql.NullString
	var photoURL sql.NullString

	err := spc.DB.QueryRow(`
		SELECT
			u.id,
			u.name,
			COALESCE(u.register_no, ''),
			u.email,
			u.dept,
			COALESCE(u.phone, ''),
			COALESCE(sp.batch, ''),
			COALESCE(sp.section, ''),
			COALESCE(sp.parent_name, ''),
			COALESCE(sp.parent_phone, ''),
			COALESCE(sp.address, ''),
			COALESCE(sp.blood_group, ''),
			sp.photo_url,
			COALESCE(mentor.name, 'Not Assigned'),
			COALESCE(m.academic_year, '')
		FROM users u
		LEFT JOIN student_profiles sp ON sp.user_id = u.id AND sp.status = 1
		LEFT JOIN mentor_mentee_map m ON m.student_user_id = u.id AND m.status = 1
		LEFT JOIN users mentor ON mentor.id = m.mentor_user_id AND mentor.status = 1
		WHERE u.id = ? AND u.role = 'student' AND u.status = 1
		LIMIT 1
	`, studentID).Scan(
		&profile.StudentID,
		&profile.Name,
		&profile.RegisterNo,
		&profile.Email,
		&profile.Dept,
		&phone,
		&batch,
		&section,
		&parentName,
		&parentPhone,
		&address,
		&bloodGroup,
		&photoURL,
		&mentorName,
		&academicYear,
	)
	if errors.Is(err, sql.ErrNoRows) {
		utils.JSONError(c, http.StatusNotFound, "Student profile not found")
		return
	} else if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load student profile")
		return
	}

	profile.Phone = phone.String
	profile.Batch = batch.String
	profile.Section = section.String
	profile.ParentName = parentName.String
	profile.ParentPhone = parentPhone.String
	profile.Address = address.String
	profile.BloodGroup = bloodGroup.String
	if photoURL.Valid {
		v := photoURL.String
		profile.PhotoURL = &v
	}
	profile.MentorName = mentorName.String
	profile.AcademicYear = academicYear.String
	profile.Programme = deriveProgrammeFromRegNo(profile.RegisterNo, profile.Dept)
	profile.Year, profile.Semester = spc.deriveYearAndSemester(studentID, profile.Batch)

	utils.JSONSuccess(c, http.StatusOK, "Student profile fetched", profile)
}

// deriveProgrammeFromRegNo resolves B.E. (1) or B.Tech. (2) from institutional register numbers like 7376222CS101.
func deriveProgrammeFromRegNo(registerNo, dept string) string {
	code := strings.TrimSpace(registerNo)
	if len(code) >= 7 && strings.HasPrefix(code, "7376") {
		switch code[6] {
		case '1':
			return "B.E. - " + dept
		case '2':
			return "B.Tech. - " + dept
		}
	}
	return "B.E. / B.Tech. - " + dept
}

// GetAcademicProgress returns read-only attendance, periodical tests, semester results,
// arrears summary, PS skill progress, and RP reward points for the logged-in student.
// GET /student/academic-progress
func (spc *StudentPortalController) GetAcademicProgress(c *gin.Context) {
	studentID, ok := spc.getAuthenticatedStudentID(c)
	if !ok {
		return
	}

	resp := models.StudentAcademicProgressResponse{
		Attendance:      make([]models.AttendanceRecord, 0),
		PeriodicalTests: make([]models.PeriodicalTestRecord, 0),
		SemesterResults: make([]models.SemesterResultRecord, 0),
		Arrears:         make([]models.ArrearFollowupRecord, 0),
		PSProgress:      make([]models.PSProgressRecord, 0),
		RPProgress:      make([]models.RPProgressRecord, 0),
	}

	// 1. Attendance
	attRows, err := spc.DB.Query(`
		SELECT id, student_user_id, month, year, percentage, classes_held, classes_attended, COALESCE(remark, ''), created_by, created_at, updated_at
		FROM attendance_monitoring
		WHERE student_user_id = ? AND status = 1
		ORDER BY year DESC, id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load attendance")
		return
	}
	var attSum float64
	for attRows.Next() {
		var r models.AttendanceRecord
		if err := attRows.Scan(&r.ID, &r.StudentUserID, &r.Month, &r.Year, &r.Percentage, &r.ClassesHeld, &r.ClassesAttended, &r.Remark, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err == nil {
			r.IsLowAttendance = r.Percentage < 75.0
			attSum += r.Percentage
			resp.Attendance = append(resp.Attendance, r)
		}
	}
	attRows.Close()
	if err := attRows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read attendance")
		return
	}
	if len(resp.Attendance) > 0 {
		avg := math.Round((attSum/float64(len(resp.Attendance)))*100) / 100
		resp.OverallAttendance = &avg
	}

	// 2. Periodical Test Marks
	testRows, err := spc.DB.Query(`
		SELECT id, student_user_id, test_name, subject, marks_obtained, max_marks, COALESCE(mentor_remark, ''), created_by, created_at, updated_at
		FROM periodical_test_marks
		WHERE student_user_id = ? AND status = 1
		ORDER BY id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load periodical tests")
		return
	}
	for testRows.Next() {
		var r models.PeriodicalTestRecord
		if err := testRows.Scan(&r.ID, &r.StudentUserID, &r.TestName, &r.Subject, &r.MarksObtained, &r.MaxMarks, &r.MentorRemark, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err == nil {
			if r.MaxMarks > 0 {
				r.Percentage = (r.MarksObtained / r.MaxMarks) * 100.0
			}
			resp.PeriodicalTests = append(resp.PeriodicalTests, r)
		}
	}
	testRows.Close()
	if err := testRows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read periodical tests")
		return
	}

	// 3. Semester Results
	semRows, err := spc.DB.Query(`
		SELECT id, student_user_id, semester, gpa, cgpa, subjects_failed, COALESCE(analysis_note, ''), created_by, created_at, updated_at
		FROM semester_result_analysis
		WHERE student_user_id = ? AND status = 1
		ORDER BY semester DESC, id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load semester results")
		return
	}
	for semRows.Next() {
		var r models.SemesterResultRecord
		if err := semRows.Scan(&r.ID, &r.StudentUserID, &r.Semester, &r.GPA, &r.CGPA, &r.SubjectsFailed, &r.AnalysisNote, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err == nil {
			resp.SemesterResults = append(resp.SemesterResults, r)
		}
	}
	semRows.Close()
	if err := semRows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read semester results")
		return
	}
	if len(resp.SemesterResults) > 0 {
		cgpa := resp.SemesterResults[0].CGPA
		resp.CurrentCGPA = &cgpa
	}

	// 4. Arrear Summary
	arrearRows, err := spc.DB.Query(`
		SELECT id, student_user_id, subject_code, subject_name, attempts, plan, followup_status, created_by, created_at, updated_at
		FROM arrear_followups
		WHERE student_user_id = ? AND status = 1
		ORDER BY id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load arrears")
		return
	}
	for arrearRows.Next() {
		var r models.ArrearFollowupRecord
		if err := arrearRows.Scan(&r.ID, &r.StudentUserID, &r.SubjectCode, &r.SubjectName, &r.Attempts, &r.Plan, &r.FollowupStatus, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err == nil {
			resp.Arrears = append(resp.Arrears, r)
		}
	}
	arrearRows.Close()
	if err := arrearRows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read arrears")
		return
	}

	// 5. PS Support Progress
	psRows, err := spc.DB.Query(`
		SELECT id, student_user_id, skill_area, target, progress_percent, COALESCE(support_given, ''), COALESCE(remark, ''), created_by, created_at, updated_at
		FROM ps_support_progress
		WHERE student_user_id = ? AND status = 1
		ORDER BY id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load PS progress")
		return
	}
	for psRows.Next() {
		var r models.PSProgressRecord
		if err := psRows.Scan(&r.ID, &r.StudentUserID, &r.SkillArea, &r.Target, &r.ProgressPercent, &r.SupportGiven, &r.Remark, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err == nil {
			resp.PSProgress = append(resp.PSProgress, r)
		}
	}
	psRows.Close()
	if err := psRows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read PS progress")
		return
	}

	// 6. RP Support Progress
	rpRows, err := spc.DB.Query(`
		SELECT id, student_user_id, points_earned, points_redeemed, period_label, COALESCE(mentor_note, ''), created_by, created_at, updated_at
		FROM rp_support_progress
		WHERE student_user_id = ? AND status = 1
		ORDER BY id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load RP progress")
		return
	}
	for rpRows.Next() {
		var r models.RPProgressRecord
		if err := rpRows.Scan(&r.ID, &r.StudentUserID, &r.PointsEarned, &r.PointsRedeemed, &r.PeriodLabel, &r.MentorNote, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err == nil {
			resp.RPProgress = append(resp.RPProgress, r)
		}
	}
	rpRows.Close()
	if err := rpRows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read RP progress")
		return
	}

	utils.JSONSuccess(c, http.StatusOK, "Academic progress fetched", resp)
}

// GetAchievements returns read-only achievements for the logged-in student.
// GET /student/achievements
func (spc *StudentPortalController) GetAchievements(c *gin.Context) {
	studentID, ok := spc.getAuthenticatedStudentID(c)
	if !ok {
		return
	}

	rows, err := spc.DB.Query(`
		SELECT id, title, level, COALESCE(description, ''), DATE_FORMAT(achievement_date, '%Y-%m-%d')
		FROM achievements
		WHERE student_user_id = ? AND status = 1
		ORDER BY achievement_date DESC, id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load achievements")
		return
	}
	defer rows.Close()

	list := make([]models.StudentAchievementItem, 0)
	for rows.Next() {
		var item models.StudentAchievementItem
		if err := rows.Scan(&item.ID, &item.Title, &item.Category, &item.Description, &item.AchievementDate); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to parse achievement")
			return
		}
		item.VerificationStatus = "Verified"
		list = append(list, item)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read achievements")
		return
	}

	utils.JSONSuccess(c, http.StatusOK, "Achievements fetched", list)
}

// GetCareerGoals returns read-only career goals for the logged-in student.
// GET /student/career-goals
func (spc *StudentPortalController) GetCareerGoals(c *gin.Context) {
	studentID, ok := spc.getAuthenticatedStudentID(c)
	if !ok {
		return
	}

	rows, err := spc.DB.Query(`
		SELECT id, student_user_id, goal_type, description, DATE_FORMAT(target_date, '%Y-%m-%d'), COALESCE(milestone, ''), goal_status, created_by, created_at, updated_at
		FROM career_goals
		WHERE student_user_id = ? AND status = 1
		ORDER BY id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load career goals")
		return
	}
	defer rows.Close()

	list := make([]models.CareerGoalRecord, 0)
	for rows.Next() {
		var r models.CareerGoalRecord
		var targetDate sql.NullString
		if err := rows.Scan(&r.ID, &r.StudentUserID, &r.GoalType, &r.Description, &targetDate, &r.Milestone, &r.GoalStatus, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to parse career goal")
			return
		}
		if targetDate.Valid {
			v := targetDate.String
			r.TargetDate = &v
		}
		list = append(list, r)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read career goals")
		return
	}

	utils.JSONSuccess(c, http.StatusOK, "Career goals fetched", list)
}

// GetDevelopmentPlan returns read-only development plan items for the logged-in student.
// GET /student/development-plan
func (spc *StudentPortalController) GetDevelopmentPlan(c *gin.Context) {
	studentID, ok := spc.getAuthenticatedStudentID(c)
	if !ok {
		return
	}

	rows, err := spc.DB.Query(`
		SELECT id, student_user_id, title, COALESCE(description, ''), DATE_FORMAT(target_date, '%Y-%m-%d'), progress_percent, plan_status, created_by, created_at, updated_at
		FROM development_plan_items
		WHERE student_user_id = ? AND status = 1
		ORDER BY id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load development plan")
		return
	}
	defer rows.Close()

	list := make([]models.DevelopmentPlanRecord, 0)
	for rows.Next() {
		var r models.DevelopmentPlanRecord
		var targetDate sql.NullString
		if err := rows.Scan(&r.ID, &r.StudentUserID, &r.Title, &r.Description, &targetDate, &r.ProgressPercent, &r.PlanStatus, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to parse development plan item")
			return
		}
		if targetDate.Valid {
			v := targetDate.String
			r.TargetDate = &v
		}
		list = append(list, r)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read development plan")
		return
	}

	utils.JSONSuccess(c, http.StatusOK, "Development plan fetched", list)
}

// GetMyMentor returns only public, official mentor details for the logged-in student's active mentor.
// Never exposes private mentor fields such as personal phone or internal notes.
// GET /student/mentor
func (spc *StudentPortalController) GetMyMentor(c *gin.Context) {
	studentID, ok := spc.getAuthenticatedStudentID(c)
	if !ok {
		return
	}

	var mentor models.StudentMentorPublicInfo
	err := spc.DB.QueryRow(`
		SELECT
			u.name,
			u.dept,
			u.email,
			COALESCE(mp.designation, 'Faculty Mentor'),
			COALESCE(mp.cabin, ''),
			m.academic_year
		FROM mentor_mentee_map m
		INNER JOIN users u ON u.id = m.mentor_user_id AND u.role = 'mentor' AND u.status = 1
		LEFT JOIN mentor_profiles mp ON mp.user_id = u.id AND mp.status = 1
		WHERE m.student_user_id = ? AND m.status = 1
		LIMIT 1
	`, studentID).Scan(
		&mentor.MentorName,
		&mentor.Dept,
		&mentor.Email,
		&mentor.Designation,
		&mentor.Cabin,
		&mentor.AcademicYear,
	)
	if errors.Is(err, sql.ErrNoRows) {
		utils.JSONSuccess(c, http.StatusOK, "No active mentor assigned", nil)
		return
	} else if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load assigned mentor")
		return
	}

	utils.JSONSuccess(c, http.StatusOK, "Assigned mentor fetched", mentor)
}
