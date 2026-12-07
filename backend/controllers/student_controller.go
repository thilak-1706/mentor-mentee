package controllers

import (
	"database/sql"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"mentor-mentee-backend/middleware"
	"mentor-mentee-backend/models"
	"mentor-mentee-backend/utils"

	"github.com/gin-gonic/gin"
)

// StudentController handles Module 02 (Mentee List), Module 03 (Student Profile), and student photos.
type StudentController struct {
	DB *sql.DB
}

// NewStudentController creates a StudentController backed by MySQL.
func NewStudentController(db *sql.DB) *StudentController {
	return &StudentController{DB: db}
}

// ListMentees returns only the students mapped to the logged-in mentor
// (or all active students when called by an admin), with search and department filters.
// GET /mentor/mentees?search=...&dept=...
func (sc *StudentController) ListMentees(c *gin.Context) {
	callerID, ok := middleware.GetAuthUserID(c)
	callerRole := middleware.GetAuthUserRole(c)
	if !ok || callerID == 0 {
		utils.JSONError(c, http.StatusUnauthorized, "Authentication required")
		return
	}

	search := strings.TrimSpace(c.Query("search"))
	dept := strings.TrimSpace(c.Query("dept"))

	var queryBuilder strings.Builder
	args := make([]interface{}, 0)

	if callerRole == "admin" {
		queryBuilder.WriteString(`
			SELECT
				u.id,
				u.name,
				COALESCE(u.register_no, ''),
				u.dept,
				u.email,
				COALESCE(sp.batch, ''),
				COALESCE(sp.section, ''),
				COALESCE(m.academic_year, 'Unassigned'),
				sp.photo_url,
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
				) AS open_arrears
			FROM users u
			LEFT JOIN student_profiles sp ON sp.user_id = u.id AND sp.status = 1
			LEFT JOIN mentor_mentee_map m ON m.student_user_id = u.id AND m.status = 1
			WHERE u.role = 'student' AND u.status = 1
		`)
	} else {
		// Mentors ONLY see students actively mapped to their JWT user ID.
		queryBuilder.WriteString(`
			SELECT
				u.id,
				u.name,
				COALESCE(u.register_no, ''),
				u.dept,
				u.email,
				COALESCE(sp.batch, ''),
				COALESCE(sp.section, ''),
				m.academic_year,
				sp.photo_url,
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
				) AS open_arrears
			FROM mentor_mentee_map m
			INNER JOIN users u ON u.id = m.student_user_id AND u.role = 'student' AND u.status = 1
			LEFT JOIN student_profiles sp ON sp.user_id = u.id AND sp.status = 1
			WHERE m.mentor_user_id = ? AND m.status = 1
		`)
		args = append(args, callerID)
	}

	if search != "" {
		like := "%" + search + "%"
		queryBuilder.WriteString(" AND (u.name LIKE ? OR u.register_no LIKE ?)")
		args = append(args, like, like)
	}

	if dept != "" && !strings.EqualFold(dept, "ALL") {
		queryBuilder.WriteString(" AND u.dept = ?")
		args = append(args, dept)
	}

	queryBuilder.WriteString(" ORDER BY u.register_no ASC, u.name ASC")

	rows, err := sc.DB.Query(queryBuilder.String(), args...)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load mentees")
		return
	}
	defer rows.Close()

	mentees := make([]models.MenteeListItem, 0)
	for rows.Next() {
		var item models.MenteeListItem
		var photoURL sql.NullString
		var latestAttendance sql.NullFloat64
		if err := rows.Scan(
			&item.StudentID,
			&item.Name,
			&item.RegisterNo,
			&item.Dept,
			&item.Email,
			&item.Batch,
			&item.Section,
			&item.AcademicYear,
			&photoURL,
			&latestAttendance,
			&item.OpenArrears,
		); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to read mentee record")
			return
		}
		if photoURL.Valid {
			val := photoURL.String
			item.PhotoURL = &val
		}
		if latestAttendance.Valid {
			val := latestAttendance.Float64
			item.LatestAttendance = &val
		}
		mentees = append(mentees, item)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read mentee records")
		return
	}

	utils.JSONSuccess(c, http.StatusOK, "Mentees fetched", mentees)
}

// GetStudentProfile returns the full student profile (Module 03) for the dossier header.
// Ownership is already enforced by middleware.RequireStudentAccess.
// GET /mentor/mentees/:studentId
func (sc *StudentController) GetStudentProfile(c *gin.Context) {
	studentID, ok := middleware.GetValidatedStudentID(c)
	if !ok || studentID == 0 {
		utils.JSONError(c, http.StatusBadRequest, "Valid studentId is required")
		return
	}

	var profile models.StudentProfileResponse
	var phone, batch, section, parentName, parentPhone, address, bloodGroup, mentorName, academicYear sql.NullString
	var photoURL sql.NullString

	query := `
		SELECT
			u.id,
			u.name,
			COALESCE(u.register_no, ''),
			u.dept,
			u.email,
			COALESCE(u.phone, ''),
			COALESCE(sp.batch, ''),
			COALESCE(sp.section, ''),
			COALESCE(sp.parent_name, ''),
			COALESCE(sp.parent_phone, ''),
			COALESCE(sp.address, ''),
			COALESCE(sp.blood_group, ''),
			sp.photo_url,
			COALESCE(mentor.name, 'Unassigned'),
			COALESCE(m.academic_year, '')
		FROM users u
		LEFT JOIN student_profiles sp ON sp.user_id = u.id AND sp.status = 1
		LEFT JOIN mentor_mentee_map m ON m.student_user_id = u.id AND m.status = 1
		LEFT JOIN users mentor ON mentor.id = m.mentor_user_id AND mentor.status = 1
		WHERE u.id = ? AND u.role = 'student' AND u.status = 1
		LIMIT 1
	`
	err := sc.DB.QueryRow(query, studentID).Scan(
		&profile.StudentID,
		&profile.Name,
		&profile.RegisterNo,
		&profile.Dept,
		&profile.Email,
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
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			utils.JSONError(c, http.StatusNotFound, "Student profile not found")
			return
		}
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
		val := photoURL.String
		profile.PhotoURL = &val
	}
	profile.MentorName = mentorName.String
	profile.AcademicYear = academicYear.String

	utils.JSONSuccess(c, http.StatusOK, "Student profile fetched", profile)
}

var allowedPhotoMimeExts = map[string]string{
	"image/jpeg": ".jpg",
	"image/png":  ".png",
	"image/webp": ".webp",
}

// UploadStudentPhoto uploads a validated JPG/PNG/WEBP image for an owned student
// and updates student_profiles.photo_url.
// POST /mentor/mentees/:studentId/photo
func (sc *StudentController) UploadStudentPhoto(c *gin.Context) {
	studentID, ok := middleware.GetValidatedStudentID(c)
	if !ok || studentID == 0 {
		utils.JSONError(c, http.StatusBadRequest, "Valid studentId is required")
		return
	}

	fileHeader, err := c.FormFile("photo")
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, "Image file field 'photo' is required")
		return
	}

	const maxPhotoBytes = 2 * 1024 * 1024
	if fileHeader.Size <= 0 || fileHeader.Size > maxPhotoBytes {
		utils.JSONError(c, http.StatusBadRequest, "Photo must be between 1 byte and 2 MB")
		return
	}

	file, err := fileHeader.Open()
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, "Unable to read uploaded file")
		return
	}
	defer file.Close()

	// Inspect actual magic bytes instead of trusting client filename or MIME header.
	headerBuf := make([]byte, 512)
	n, err := file.Read(headerBuf)
	if err != nil && !errors.Is(err, io.EOF) {
		utils.JSONError(c, http.StatusBadRequest, "Failed to inspect image content")
		return
	}
	detectedMime := http.DetectContentType(headerBuf[:n])
	ext, valid := allowedPhotoMimeExts[detectedMime]
	if !valid {
		utils.JSONError(c, http.StatusBadRequest, "Only JPG, PNG, or WEBP images are allowed")
		return
	}

	if _, err := file.Seek(0, io.SeekStart); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to process uploaded image")
		return
	}

	uploadDir := filepath.Join("uploads", "students")
	if err := os.MkdirAll(uploadDir, 0755); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to prepare upload directory")
		return
	}

	filename := fmt.Sprintf("student_%d_%d%s", studentID, time.Now().UnixNano(), ext)
	destPath := filepath.Join(uploadDir, filename)

	dst, err := os.Create(destPath)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to store photo file")
		return
	}
	if _, err := io.Copy(dst, file); err != nil {
		_ = dst.Close()
		_ = os.Remove(destPath)
		utils.JSONError(c, http.StatusInternalServerError, "Failed to write photo file")
		return
	}
	_ = dst.Close()

	// Check previous photo path so we can clean it up after updating DB.
	var oldPhoto sql.NullString
	_ = sc.DB.QueryRow(`SELECT photo_url FROM student_profiles WHERE user_id = ? AND status = 1`, studentID).Scan(&oldPhoto)

	photoURL := "/uploads/students/" + filename
	res, err := sc.DB.Exec(`UPDATE student_profiles SET photo_url = ? WHERE user_id = ? AND status = 1`, photoURL, studentID)
	if err != nil {
		_ = os.Remove(destPath)
		utils.JSONError(c, http.StatusInternalServerError, "Failed to save student photo URL")
		return
	}
	if affected, _ := res.RowsAffected(); affected == 0 {
		// Create profile row if missing for a valid student
		_, _ = sc.DB.Exec(
			`INSERT INTO student_profiles (user_id, batch, section, parent_name, parent_phone, photo_url, status) VALUES (?, '', '', '', '', ?, 1)`,
			studentID, photoURL,
		)
	}

	if oldPhoto.Valid && strings.HasPrefix(oldPhoto.String, "/uploads/students/") {
		oldFile := filepath.Join(".", filepath.FromSlash(strings.TrimPrefix(oldPhoto.String, "/")))
		_ = os.Remove(oldFile)
	}

	utils.JSONSuccess(c, http.StatusOK, "Student photo uploaded successfully", gin.H{
		"photo_url": photoURL,
	})
}

// DeleteStudentPhoto removes a student's uploaded photo and restores the initials placeholder.
// DELETE /mentor/mentees/:studentId/photo
func (sc *StudentController) DeleteStudentPhoto(c *gin.Context) {
	studentID, ok := middleware.GetValidatedStudentID(c)
	if !ok || studentID == 0 {
		utils.JSONError(c, http.StatusBadRequest, "Valid studentId is required")
		return
	}

	var oldPhoto sql.NullString
	_ = sc.DB.QueryRow(`SELECT photo_url FROM student_profiles WHERE user_id = ? AND status = 1`, studentID).Scan(&oldPhoto)

	if _, err := sc.DB.Exec(`UPDATE student_profiles SET photo_url = NULL WHERE user_id = ? AND status = 1`, studentID); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to remove student photo")
		return
	}

	if oldPhoto.Valid && strings.HasPrefix(oldPhoto.String, "/uploads/students/") {
		oldFile := filepath.Join(".", filepath.FromSlash(strings.TrimPrefix(oldPhoto.String, "/")))
		_ = os.Remove(oldFile)
	}

	utils.JSONSuccess(c, http.StatusOK, "Student photo removed", gin.H{"photo_url": nil})
}
