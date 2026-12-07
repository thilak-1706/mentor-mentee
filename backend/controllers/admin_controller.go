package controllers

import (
	"database/sql"
	"errors"
	"net/http"
	"strings"

	"mentor-mentee-backend/models"
	"mentor-mentee-backend/utils"

	"github.com/gin-gonic/gin"
)

// AdminController handles Admin mentor-mentee mappings and directories.
type AdminController struct {
	DB *sql.DB
}

// NewAdminController creates an AdminController backed by MySQL.
func NewAdminController(db *sql.DB) *AdminController {
	return &AdminController{DB: db}
}

// ListMappings returns all active mentor-mentee mappings.
// GET /admin/mentor-mentee
func (ac *AdminController) ListMappings(c *gin.Context) {
	query := `
		SELECT
			m.id,
			mentor.id,
			mentor.name,
			mentor.email,
			mentor.dept,
			student.id,
			student.name,
			student.email,
			student.dept,
			COALESCE(student.register_no, ''),
			m.academic_year
		FROM mentor_mentee_map m
		INNER JOIN users mentor ON mentor.id = m.mentor_user_id AND mentor.status = 1
		INNER JOIN users student ON student.id = m.student_user_id AND student.status = 1
		WHERE m.status = 1
		ORDER BY mentor.name ASC, student.register_no ASC
	`
	rows, err := ac.DB.Query(query)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to fetch mentor-mentee mappings")
		return
	}
	defer rows.Close()

	mappings := make([]models.MentorMenteeMapping, 0)
	for rows.Next() {
		var row models.MentorMenteeMapping
		if err := rows.Scan(
			&row.ID,
			&row.MentorID,
			&row.MentorName,
			&row.MentorEmail,
			&row.MentorDept,
			&row.StudentID,
			&row.StudentName,
			&row.StudentEmail,
			&row.StudentDept,
			&row.RegisterNo,
			&row.AcademicYear,
		); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to read mapping row")
			return
		}
		mappings = append(mappings, row)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read mappings")
		return
	}

	utils.JSONSuccess(c, http.StatusOK, "Mappings fetched", mappings)
}

// ListMentors returns all active mentors with their current mentee count.
// GET /admin/mentors
func (ac *AdminController) ListMentors(c *gin.Context) {
	query := `
		SELECT
			u.id,
			u.name,
			u.email,
			u.dept,
			COALESCE(mp.designation, 'Assistant Professor'),
			COALESCE(mp.cabin, ''),
			COALESCE(NULLIF(mp.phone, ''), COALESCE(u.phone, '')),
			COALESCE(mp.bio, ''),
			(
				SELECT COUNT(*)
				FROM mentor_mentee_map m
				INNER JOIN users s ON s.id = m.student_user_id AND s.status = 1
				WHERE m.mentor_user_id = u.id AND m.status = 1
			) AS mentee_count
		FROM users u
		LEFT JOIN mentor_profiles mp ON mp.user_id = u.id AND mp.status = 1
		WHERE u.role = 'mentor' AND u.status = 1
		ORDER BY u.name ASC
	`
	rows, err := ac.DB.Query(query)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to fetch mentors")
		return
	}
	defer rows.Close()

	mentors := make([]models.MentorProfileResponse, 0)
	for rows.Next() {
		var m models.MentorProfileResponse
		if err := rows.Scan(&m.UserID, &m.Name, &m.Email, &m.Dept, &m.Designation, &m.Cabin, &m.Phone, &m.Bio, &m.MenteeCount); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to read mentor row")
			return
		}
		mentors = append(mentors, m)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read mentors")
		return
	}

	utils.JSONSuccess(c, http.StatusOK, "Mentors fetched", mentors)
}

// ListStudents returns all active students and their currently assigned mentor (if any).
// GET /admin/students
func (ac *AdminController) ListStudents(c *gin.Context) {
	query := `
		SELECT
			u.id,
			u.name,
			u.email,
			u.dept,
			COALESCE(u.register_no, ''),
			COALESCE(sp.batch, ''),
			COALESCE(sp.section, ''),
			mentor.name
		FROM users u
		LEFT JOIN student_profiles sp ON sp.user_id = u.id AND sp.status = 1
		LEFT JOIN mentor_mentee_map m ON m.student_user_id = u.id AND m.status = 1
		LEFT JOIN users mentor ON mentor.id = m.mentor_user_id AND mentor.status = 1
		WHERE u.role = 'student' AND u.status = 1
		ORDER BY u.register_no ASC, u.name ASC
	`
	rows, err := ac.DB.Query(query)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to fetch students")
		return
	}
	defer rows.Close()

	students := make([]models.AdminStudentSummary, 0)
	for rows.Next() {
		var s models.AdminStudentSummary
		var mentorName sql.NullString
		if err := rows.Scan(&s.ID, &s.Name, &s.Email, &s.Dept, &s.RegisterNo, &s.Batch, &s.Section, &mentorName); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to read student row")
			return
		}
		if mentorName.Valid {
			val := mentorName.String
			s.MentorName = &val
		}
		students = append(students, s)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read students")
		return
	}

	utils.JSONSuccess(c, http.StatusOK, "Students fetched", students)
}

// CreateMapping assigns a student to a mentor.
// POST /admin/mentor-mentee
func (ac *AdminController) CreateMapping(c *gin.Context) {
	var req models.CreateMappingRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "mentor_user_id, student_user_id, and academic_year are required")
		return
	}
	if req.MentorUserID == 0 || req.StudentUserID == 0 {
		utils.JSONError(c, http.StatusBadRequest, "Valid mentor_user_id and student_user_id are required")
		return
	}

	// Verify mentor exists and is active.
	var mentorCheck int
	err := ac.DB.QueryRow(`SELECT 1 FROM users WHERE id = ? AND role = 'mentor' AND status = 1 LIMIT 1`, req.MentorUserID).Scan(&mentorCheck)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			utils.JSONError(c, http.StatusNotFound, "Mentor not found")
			return
		}
		utils.JSONError(c, http.StatusInternalServerError, "Failed to verify mentor")
		return
	}

	// Verify student exists and is active.
	var studentCheck int
	err = ac.DB.QueryRow(`SELECT 1 FROM users WHERE id = ? AND role = 'student' AND status = 1 LIMIT 1`, req.StudentUserID).Scan(&studentCheck)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			utils.JSONError(c, http.StatusNotFound, "Student not found")
			return
		}
		utils.JSONError(c, http.StatusInternalServerError, "Failed to verify student")
		return
	}

	// Prevent duplicate active mapping for the same student.
	var existingMentorID uint64
	err = ac.DB.QueryRow(`SELECT mentor_user_id FROM mentor_mentee_map WHERE student_user_id = ? AND status = 1 LIMIT 1`, req.StudentUserID).Scan(&existingMentorID)
	if err == nil {
		if existingMentorID == req.MentorUserID {
			utils.JSONError(c, http.StatusConflict, "This student is already assigned to the selected mentor")
			return
		}
		utils.JSONError(c, http.StatusConflict, "This student is already assigned to another mentor; remove the existing mapping first")
		return
	} else if !errors.Is(err, sql.ErrNoRows) {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to check existing mappings")
		return
	}

	res, err := ac.DB.Exec(
		`INSERT INTO mentor_mentee_map (mentor_user_id, student_user_id, academic_year, status) VALUES (?, ?, ?, 1)`,
		req.MentorUserID,
		req.StudentUserID,
		strings.TrimSpace(req.AcademicYear),
	)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to create mentor-mentee mapping")
		return
	}

	newID, _ := res.LastInsertId()
	utils.JSONSuccess(c, http.StatusCreated, "Mentor-mentee mapping created", gin.H{
		"id":              newID,
		"mentor_user_id":  req.MentorUserID,
		"student_user_id": req.StudentUserID,
		"academic_year":   strings.TrimSpace(req.AcademicYear),
	})
}

// UpdateMapping updates the assigned mentor or academic year on an active mapping.
// PUT /admin/mentor-mentee/:id
func (ac *AdminController) UpdateMapping(c *gin.Context) {
	mappingID, err := utils.ParsePositiveID(c.Param("id"), "id")
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	var req models.UpdateMappingRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "mentor_user_id and academic_year are required")
		return
	}

	var mentorCheck int
	if err := ac.DB.QueryRow(`SELECT 1 FROM users WHERE id = ? AND role = 'mentor' AND status = 1 LIMIT 1`, req.MentorUserID).Scan(&mentorCheck); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			utils.JSONError(c, http.StatusNotFound, "Mentor not found")
			return
		}
		utils.JSONError(c, http.StatusInternalServerError, "Failed to verify mentor")
		return
	}

	res, err := ac.DB.Exec(
		`UPDATE mentor_mentee_map SET mentor_user_id = ?, academic_year = ? WHERE id = ? AND status = 1`,
		req.MentorUserID,
		strings.TrimSpace(req.AcademicYear),
		mappingID,
	)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to update mapping")
		return
	}

	affected, _ := res.RowsAffected()
	if affected == 0 {
		utils.JSONError(c, http.StatusNotFound, "Active mapping not found")
		return
	}

	utils.JSONSuccess(c, http.StatusOK, "Mapping updated successfully", gin.H{
		"id":             mappingID,
		"mentor_user_id": req.MentorUserID,
		"academic_year":  strings.TrimSpace(req.AcademicYear),
	})
}

// DeleteMapping soft-deletes a mentor-mentee mapping (sets status = 0).
// DELETE /admin/mentor-mentee/:id
func (ac *AdminController) DeleteMapping(c *gin.Context) {
	mappingID, err := utils.ParsePositiveID(c.Param("id"), "id")
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	res, err := ac.DB.Exec(`UPDATE mentor_mentee_map SET status = 0 WHERE id = ? AND status = 1`, mappingID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to remove mapping")
		return
	}

	affected, _ := res.RowsAffected()
	if affected == 0 {
		utils.JSONError(c, http.StatusNotFound, "Active mapping not found")
		return
	}

	utils.JSONSuccess(c, http.StatusOK, "Mentor-mentee mapping removed", gin.H{"id": mappingID})
}

// GetDashboard returns Admin oversight metrics: mentees per mentor, open arrears count, and low-attendance flags.
// GET /admin/dashboard
func (ac *AdminController) GetDashboard(c *gin.Context) {
	resp := models.AdminDashboardResponse{
		Mentors:         make([]models.AdminMentorSummary, 0),
		FlaggedStudents: make([]models.AdminFlaggedStudent, 0),
	}

	mentorRows, err := ac.DB.Query(`
		SELECT
			u.id,
			u.name,
			u.email,
			u.dept,
			COALESCE(mp.designation, 'Assistant Professor'),
			COALESCE(mp.cabin, ''),
			(
				SELECT COUNT(*)
				FROM mentor_mentee_map m
				INNER JOIN users s ON s.id = m.student_user_id AND s.role = 'student' AND s.status = 1
				WHERE m.mentor_user_id = u.id AND m.status = 1
			) AS mentee_count,
			(
				SELECT COUNT(*)
				FROM arrear_followups ar
				INNER JOIN mentor_mentee_map m ON m.student_user_id = ar.student_user_id AND m.status = 1
				INNER JOIN users s ON s.id = m.student_user_id AND s.role = 'student' AND s.status = 1
				WHERE m.mentor_user_id = u.id AND ar.status = 1 AND ar.followup_status IN ('open', 'in_progress')
			) AS open_arrears_count,
			(
				SELECT COUNT(*)
				FROM mentor_mentee_map m
				INNER JOIN users s ON s.id = m.student_user_id AND s.role = 'student' AND s.status = 1
				WHERE m.mentor_user_id = u.id
				  AND m.status = 1
				  AND COALESCE((
					SELECT a.percentage
					FROM attendance_monitoring a
					WHERE a.student_user_id = s.id AND a.status = 1
					ORDER BY a.year DESC, a.id DESC
					LIMIT 1
				  ), 100.00) < 75.00
			) AS low_attendance_flags
		FROM users u
		LEFT JOIN mentor_profiles mp ON mp.user_id = u.id AND mp.status = 1
		WHERE u.role = 'mentor' AND u.status = 1
		ORDER BY mentee_count DESC, u.name ASC
	`)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load mentor summary for Admin dashboard")
		return
	}
	defer mentorRows.Close()

	for mentorRows.Next() {
		var item models.AdminMentorSummary
		if scanErr := mentorRows.Scan(
			&item.UserID,
			&item.Name,
			&item.Email,
			&item.Dept,
			&item.Designation,
			&item.Cabin,
			&item.MenteeCount,
			&item.OpenArrearsCount,
			&item.LowAttendanceFlags,
		); scanErr != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to read mentor summary row")
			return
		}
		resp.Mentors = append(resp.Mentors, item)
	}
	if err := mentorRows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read mentor summary")
		return
	}
	resp.TotalMentors = len(resp.Mentors)

	studentRows, err := ac.DB.Query(`
		SELECT
			u.id,
			u.name,
			COALESCE(u.register_no, ''),
			u.dept,
			COALESCE(sp.batch, ''),
			COALESCE(sp.section, ''),
			COALESCE(mentor.name, 'Unassigned'),
			(
				SELECT a.percentage
				FROM attendance_monitoring a
				WHERE a.student_user_id = u.id AND a.status = 1
				ORDER BY a.year DESC, a.id DESC
				LIMIT 1
			) AS latest_attendance,
			(
				SELECT COUNT(*)
				FROM arrear_followups ar
				WHERE ar.student_user_id = u.id AND ar.status = 1 AND ar.followup_status IN ('open', 'in_progress')
			) AS open_arrears_count
		FROM users u
		LEFT JOIN student_profiles sp ON sp.user_id = u.id AND sp.status = 1
		LEFT JOIN mentor_mentee_map m ON m.student_user_id = u.id AND m.status = 1
		LEFT JOIN users mentor ON mentor.id = m.mentor_user_id AND mentor.role = 'mentor' AND mentor.status = 1
		WHERE u.role = 'student' AND u.status = 1
		ORDER BY open_arrears_count DESC, latest_attendance ASC, u.register_no ASC
	`)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load student risk flags for Admin dashboard")
		return
	}
	defer studentRows.Close()

	for studentRows.Next() {
		var row models.AdminFlaggedStudent
		var latestAtt sql.NullFloat64
		if scanErr := studentRows.Scan(
			&row.StudentID,
			&row.Name,
			&row.RegisterNo,
			&row.Dept,
			&row.Batch,
			&row.Section,
			&row.MentorName,
			&latestAtt,
			&row.OpenArrearsCount,
		); scanErr != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to read student flag row")
			return
		}

		resp.TotalStudents++
		if row.MentorName != "Unassigned" {
			resp.AssignedStudents++
		} else {
			resp.UnassignedStudents++
		}
		resp.OpenArrearsCount += row.OpenArrearsCount

		if latestAtt.Valid {
			val := latestAtt.Float64
			row.LatestAttendance = &val
			if val < 75.0 {
				row.LowAttendance = true
				resp.LowAttendanceFlags++
			}
		}

		if row.LowAttendance || row.OpenArrearsCount > 0 {
			resp.FlaggedStudents = append(resp.FlaggedStudents, row)
		}
	}
	if err := studentRows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read student flags")
		return
	}

	utils.JSONSuccess(c, http.StatusOK, "Admin dashboard fetched", resp)
}

