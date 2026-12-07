package controllers

import (
	"database/sql"
	"errors"
	"net/http"
	"strings"

	"mentor-mentee-backend/middleware"
	"mentor-mentee-backend/models"
	"mentor-mentee-backend/utils"

	"github.com/gin-gonic/gin"
)

// MentorController handles Module 01 (Mentor Details) and Mentor Dashboard endpoints.
type MentorController struct {
	DB *sql.DB
}

// NewMentorController creates a MentorController backed by MySQL.
func NewMentorController(db *sql.DB) *MentorController {
	return &MentorController{DB: db}
}

func (mc *MentorController) fetchMentorProfile(userID uint64) (*models.MentorProfileResponse, error) {
	var profile models.MentorProfileResponse
	var bio sql.NullString
	var cabin, phone, designation sql.NullString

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
		WHERE u.id = ? AND u.role = 'mentor' AND u.status = 1
		LIMIT 1
	`
	err := mc.DB.QueryRow(query, userID).Scan(
		&profile.UserID,
		&profile.Name,
		&profile.Email,
		&profile.Dept,
		&designation,
		&cabin,
		&phone,
		&bio,
		&profile.MenteeCount,
	)
	if err != nil {
		return nil, err
	}

	profile.Designation = designation.String
	profile.Cabin = cabin.String
	profile.Phone = phone.String
	profile.Bio = bio.String
	return &profile, nil
}

// GetMyProfile returns the logged-in mentor's profile and active mentee count.
// GET /mentors/me
func (mc *MentorController) GetMyProfile(c *gin.Context) {
	userID, ok := middleware.GetAuthUserID(c)
	if !ok || userID == 0 {
		utils.JSONError(c, http.StatusUnauthorized, "Authentication required")
		return
	}

	profile, err := mc.fetchMentorProfile(userID)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			utils.JSONError(c, http.StatusNotFound, "Mentor profile not found")
			return
		}
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load mentor profile")
		return
	}

	utils.JSONSuccess(c, http.StatusOK, "Mentor profile fetched", profile)
}

// UpdateMyProfile updates only the logged-in mentor's profile (derived from JWT).
// PUT /mentors/me
func (mc *MentorController) UpdateMyProfile(c *gin.Context) {
	userID, ok := middleware.GetAuthUserID(c)
	if !ok || userID == 0 {
		utils.JSONError(c, http.StatusUnauthorized, "Authentication required")
		return
	}

	var req models.UpdateMentorProfileRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "Name, department, and designation are required")
		return
	}

	tx, err := mc.DB.Begin()
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to start database transaction")
		return
	}
	defer tx.Rollback()

	_, err = tx.Exec(
		`UPDATE users SET name = ?, dept = ?, phone = ? WHERE id = ? AND role = 'mentor' AND status = 1`,
		strings.TrimSpace(req.Name),
		strings.TrimSpace(req.Dept),
		strings.TrimSpace(req.Phone),
		userID,
	)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to update mentor user details")
		return
	}

	_, err = tx.Exec(`
		INSERT INTO mentor_profiles (user_id, cabin, phone, designation, bio, status)
		VALUES (?, ?, ?, ?, ?, 1)
		ON DUPLICATE KEY UPDATE
			cabin = VALUES(cabin),
			phone = VALUES(phone),
			designation = VALUES(designation),
			bio = VALUES(bio),
			status = 1
	`,
		userID,
		strings.TrimSpace(req.Cabin),
		strings.TrimSpace(req.Phone),
		strings.TrimSpace(req.Designation),
		strings.TrimSpace(req.Bio),
	)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to update mentor profile")
		return
	}

	if err := tx.Commit(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to save mentor profile changes")
		return
	}

	updated, err := mc.fetchMentorProfile(userID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Profile updated, but failed to reload")
		return
	}

	utils.JSONSuccess(c, http.StatusOK, "Mentor profile updated successfully", updated)
}

// GetDashboard returns KPI counts and recent follow-up activities for the logged-in mentor.
// GET /mentor/dashboard
func (mc *MentorController) GetDashboard(c *gin.Context) {
	userID, ok := middleware.GetAuthUserID(c)
	if !ok || userID == 0 {
		utils.JSONError(c, http.StatusUnauthorized, "Authentication required")
		return
	}

	profile, err := mc.fetchMentorProfile(userID)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			utils.JSONError(c, http.StatusNotFound, "Mentor profile not found")
			return
		}
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load mentor dashboard")
		return
	}

	var lowAttendanceCount int
	_ = mc.DB.QueryRow(`
		SELECT COUNT(DISTINCT a.student_user_id)
		FROM attendance_monitoring a
		INNER JOIN mentor_mentee_map m ON m.student_user_id = a.student_user_id AND m.status = 1
		WHERE m.mentor_user_id = ? AND a.status = 1 AND a.percentage < 75.00
	`, userID).Scan(&lowAttendanceCount)

	var openArrearsCount int
	_ = mc.DB.QueryRow(`
		SELECT COUNT(*)
		FROM arrear_followups ar
		INNER JOIN mentor_mentee_map m ON m.student_user_id = ar.student_user_id AND m.status = 1
		WHERE m.mentor_user_id = ? AND ar.status = 1 AND ar.followup_status IN ('open', 'in_progress')
	`, userID).Scan(&openArrearsCount)

	activities := make([]models.MentorDashboardActivity, 0)
	rows, err := mc.DB.Query(`
		SELECT section, student_id, student_name, register_no, summary, activity_at
		FROM (
			SELECT 'Counselling' AS section, u.id AS student_id, u.name AS student_name, COALESCE(u.register_no, '') AS register_no,
			       CONCAT(cr.category, ': ', LEFT(cr.notes, 80)) AS summary, DATE_FORMAT(cr.counsel_date, '%Y-%m-%d') AS activity_at
			FROM counselling_records cr
			INNER JOIN mentor_mentee_map m ON m.student_user_id = cr.student_user_id AND m.status = 1
			INNER JOIN users u ON u.id = cr.student_user_id AND u.status = 1
			WHERE m.mentor_user_id = ? AND cr.status = 1
			UNION ALL
			SELECT 'Parent Comm' AS section, u.id AS student_id, u.name AS student_name, COALESCE(u.register_no, '') AS register_no,
			       CONCAT(pc.mode, ': ', LEFT(pc.summary, 80)) AS summary, DATE_FORMAT(pc.contact_date, '%Y-%m-%d') AS activity_at
			FROM parent_communications pc
			INNER JOIN mentor_mentee_map m ON m.student_user_id = pc.student_user_id AND m.status = 1
			INNER JOIN users u ON u.id = pc.student_user_id AND u.status = 1
			WHERE m.mentor_user_id = ? AND pc.status = 1
			UNION ALL
			SELECT 'Meeting Minutes' AS section, u.id AS student_id, u.name AS student_name, COALESCE(u.register_no, '') AS register_no,
			       mm.agenda AS summary, DATE_FORMAT(mm.meeting_date, '%Y-%m-%d') AS activity_at
			FROM mentor_meeting_minutes mm
			INNER JOIN mentor_mentee_map m ON m.student_user_id = mm.student_user_id AND m.status = 1
			INNER JOIN users u ON u.id = mm.student_user_id AND u.status = 1
			WHERE m.mentor_user_id = ? AND mm.status = 1
		) AS combined
		ORDER BY activity_at DESC
		LIMIT 6
	`, userID, userID, userID)
	if err == nil {
		defer rows.Close()
		for rows.Next() {
			var act models.MentorDashboardActivity
			if scanErr := rows.Scan(&act.Section, &act.StudentID, &act.StudentName, &act.RegisterNo, &act.Summary, &act.ActivityAt); scanErr == nil {
				activities = append(activities, act)
			}
		}
		if err := rows.Err(); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to read recent activities")
			return
		}
	}

	utils.JSONSuccess(c, http.StatusOK, "Mentor dashboard fetched", models.MentorDashboardResponse{
		Mentor:             *profile,
		TotalMentees:       profile.MenteeCount,
		LowAttendanceCount: lowAttendanceCount,
		OpenArrearsCount:   openArrearsCount,
		RecentActivities:   activities,
	})
}

