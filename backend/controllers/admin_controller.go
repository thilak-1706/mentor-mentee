package controllers

import (
	"database/sql"
	"errors"
	"net/http"
	"strconv"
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

// ListStudents returns active students and their currently assigned mentor (if any).
// Supports scalable server-side filtering (?search=, ?dept=, ?batch=, ?section=, ?unassigned=true, ?limit=N).
// GET /admin/students
func (ac *AdminController) ListStudents(c *gin.Context) {
	search := strings.TrimSpace(c.Query("search"))
	dept := strings.TrimSpace(c.Query("dept"))
	batch := strings.TrimSpace(c.Query("batch"))
	section := strings.TrimSpace(c.Query("section"))
	unassigned := strings.EqualFold(strings.TrimSpace(c.Query("unassigned")), "true") || strings.TrimSpace(c.Query("unassigned")) == "1"

	limit := 0
	if rawLimit := strings.TrimSpace(c.Query("limit")); rawLimit != "" {
		if parsed, err := strconv.Atoi(rawLimit); err == nil && parsed > 0 {
			if parsed > 200 {
				parsed = 200
			}
			limit = parsed
		}
	}

	var qb strings.Builder
	args := make([]interface{}, 0)

	qb.WriteString(`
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
	`)

	if search != "" {
		like := "%" + search + "%"
		qb.WriteString(" AND (u.register_no LIKE ? OR u.name LIKE ? OR u.email LIKE ?)")
		args = append(args, like, like, like)
	}
	if dept != "" && !strings.EqualFold(dept, "ALL") {
		qb.WriteString(" AND u.dept = ?")
		args = append(args, dept)
	}
	if batch != "" && !strings.EqualFold(batch, "ALL") {
		qb.WriteString(" AND sp.batch = ?")
		args = append(args, batch)
	}
	if section != "" && !strings.EqualFold(section, "ALL") {
		qb.WriteString(" AND sp.section = ?")
		args = append(args, section)
	}
	if unassigned {
		qb.WriteString(" AND m.id IS NULL")
	}

	qb.WriteString(" ORDER BY u.register_no ASC, u.name ASC")
	if limit > 0 {
		qb.WriteString(" LIMIT ?")
		args = append(args, limit)
	}

	rows, err := ac.DB.Query(qb.String(), args...)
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

// GetStudentFilters returns lightweight cohort metadata (distinct depts, batches, sections, and unassigned count)
// so large cohorts (e.g. 8,000+ students) do not need full client-side loading.
// GET /admin/students/filters
func (ac *AdminController) GetStudentFilters(c *gin.Context) {
	var totalStudents, unassignedCount int
	if err := ac.DB.QueryRow(`
		SELECT
			COUNT(*) AS total_students,
			COALESCE(SUM(CASE WHEN m.id IS NULL THEN 1 ELSE 0 END), 0) AS unassigned_count
		FROM users u
		LEFT JOIN mentor_mentee_map m ON m.student_user_id = u.id AND m.status = 1
		WHERE u.role = 'student' AND u.status = 1
	`).Scan(&totalStudents, &unassignedCount); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to count students")
		return
	}

	collectDistinct := func(query string) ([]string, error) {
		rows, err := ac.DB.Query(query)
		if err != nil {
			return nil, err
		}
		defer rows.Close()
		out := make([]string, 0)
		for rows.Next() {
			var v string
			if err := rows.Scan(&v); err == nil && strings.TrimSpace(v) != "" {
				out = append(out, strings.TrimSpace(v))
			}
		}
		if err := rows.Err(); err != nil {
			return nil, err
		}
		return out, nil
	}

	depts, err := collectDistinct(`SELECT DISTINCT dept FROM users WHERE role = 'student' AND status = 1 AND dept <> '' ORDER BY dept ASC`)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to fetch student departments")
		return
	}
	batches, err := collectDistinct(`SELECT DISTINCT sp.batch FROM student_profiles sp INNER JOIN users u ON u.id = sp.user_id AND u.role = 'student' AND u.status = 1 WHERE sp.status = 1 AND sp.batch <> '' ORDER BY sp.batch DESC`)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to fetch student batches")
		return
	}
	sections, err := collectDistinct(`SELECT DISTINCT sp.section FROM student_profiles sp INNER JOIN users u ON u.id = sp.user_id AND u.role = 'student' AND u.status = 1 WHERE sp.status = 1 AND sp.section <> '' ORDER BY sp.section ASC`)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to fetch student sections")
		return
	}

	utils.JSONSuccess(c, http.StatusOK, "Student filters fetched", gin.H{
		"total_students":   totalStudents,
		"unassigned_count": unassignedCount,
		"depts":            depts,
		"batches":          batches,
		"sections":         sections,
	})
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

// BulkCreateMappings assigns multiple students to a mentor in a single transaction.
// POST /admin/mentor-mentee/bulk
func (ac *AdminController) BulkCreateMappings(c *gin.Context) {
	var req models.BulkCreateMappingRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "mentor_user_id, student_user_ids, and academic_year are required")
		return
	}
	year := strings.TrimSpace(req.AcademicYear)
	if req.MentorUserID == 0 || year == "" || len(req.StudentUserIDs) == 0 {
		utils.JSONError(c, http.StatusBadRequest, "Valid mentor_user_id, student_user_ids, and academic_year are required")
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

	tx, err := ac.DB.Begin()
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to start batch mapping transaction")
		return
	}
	defer func() {
		if tx != nil {
			_ = tx.Rollback()
		}
	}()

	seen := make(map[uint64]bool, len(req.StudentUserIDs))
	assignedCount := 0
	skippedCount := 0

	for _, sid := range req.StudentUserIDs {
		if sid == 0 || seen[sid] {
			continue
		}
		seen[sid] = true

		var studentCheck int
		if err := tx.QueryRow(`SELECT 1 FROM users WHERE id = ? AND role = 'student' AND status = 1 LIMIT 1`, sid).Scan(&studentCheck); err != nil {
			if errors.Is(err, sql.ErrNoRows) {
				skippedCount++
				continue
			}
			utils.JSONError(c, http.StatusInternalServerError, "Failed to verify student during batch assignment")
			return
		}

		var existingMentorID uint64
		err := tx.QueryRow(`SELECT mentor_user_id FROM mentor_mentee_map WHERE student_user_id = ? AND status = 1 LIMIT 1`, sid).Scan(&existingMentorID)
		if err == nil {
			if existingMentorID == req.MentorUserID || !req.Reassign {
				skippedCount++
				continue
			}
			if _, updErr := tx.Exec(`UPDATE mentor_mentee_map SET status = 0 WHERE student_user_id = ? AND status = 1`, sid); updErr != nil {
				utils.JSONError(c, http.StatusInternalServerError, "Failed to replace previous student mapping")
				return
			}
		} else if !errors.Is(err, sql.ErrNoRows) {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to inspect existing student mapping")
			return
		}

		if _, insErr := tx.Exec(
			`INSERT INTO mentor_mentee_map (mentor_user_id, student_user_id, academic_year, status) VALUES (?, ?, ?, 1)`,
			req.MentorUserID, sid, year,
		); insErr != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to save student mapping")
			return
		}
		assignedCount++
	}

	if err := tx.Commit(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to commit batch mappings")
		return
	}
	tx = nil

	utils.JSONSuccess(c, http.StatusCreated, "Batch mentor-mentee assignment completed", gin.H{
		"mentor_user_id": req.MentorUserID,
		"academic_year":  year,
		"assigned_count": assignedCount,
		"skipped_count":  skippedCount,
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

