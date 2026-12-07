package controllers

import (
	"database/sql"
	"errors"
	"fmt"
	"net/http"
	"strings"

	"mentor-mentee-backend/middleware"
	"mentor-mentee-backend/models"
	"mentor-mentee-backend/utils"

	"github.com/gin-gonic/gin"
)

// DossierController manages all 18 student-level dossier sections.
type DossierController struct {
	DB *sql.DB
}

// NewDossierController creates a DossierController backed by MySQL.
func NewDossierController(db *sql.DB) *DossierController {
	return &DossierController{DB: db}
}

// ============================================================================
// Shared Security & Persistence Helpers
// ============================================================================

func (dc *DossierController) getStudentAndAuthor(c *gin.Context) (uint64, uint64, bool) {
	studentID, ok := middleware.GetValidatedStudentID(c)
	if !ok || studentID == 0 {
		utils.JSONError(c, http.StatusBadRequest, "Valid studentId is required")
		return 0, 0, false
	}
	authorID, ok := middleware.GetAuthUserID(c)
	if !ok || authorID == 0 {
		utils.JSONError(c, http.StatusUnauthorized, "Authentication required")
		return 0, 0, false
	}
	return studentID, authorID, true
}

func (dc *DossierController) getStudentAndRecordID(c *gin.Context) (uint64, uint64, bool) {
	studentID, ok := middleware.GetValidatedStudentID(c)
	if !ok || studentID == 0 {
		utils.JSONError(c, http.StatusBadRequest, "Valid studentId is required")
		return 0, 0, false
	}
	recordID, err := utils.ParsePositiveID(c.Param("id"), "id")
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return 0, 0, false
	}
	return studentID, recordID, true
}

// activeRowExists verifies that an active row exists for the given student (avoids MySQL 0-row update ambiguity).
func (dc *DossierController) activeRowExists(tableName string, recordID, studentID uint64) (bool, error) {
	var exists int
	query := fmt.Sprintf("SELECT 1 FROM %s WHERE id = ? AND student_user_id = ? AND status = 1 LIMIT 1", tableName)
	err := dc.DB.QueryRow(query, recordID, studentID).Scan(&exists)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return false, nil
		}
		return false, err
	}
	return true, nil
}

func (dc *DossierController) softDeleteSectionRow(c *gin.Context, tableName string, label string) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}

	deleted, err := utils.SoftDeleteStudentRecord(dc.DB, tableName, recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to delete "+label)
		return
	}
	if !deleted {
		utils.JSONError(c, http.StatusNotFound, label+" record not found")
		return
	}

	utils.JSONSuccess(c, http.StatusOK, label+" record deleted", gin.H{"id": recordID})
}

var allowedRemarkColumns = map[string]string{
	"attendance_monitoring":    "remark",
	"ps_support_progress":      "remark",
	"rp_support_progress":      "mentor_note",
	"periodical_test_marks":    "mentor_remark",
	"semester_result_analysis": "analysis_note",
}

// updateSectionRemark updates ONLY the mentor remark/note column on seeded academic tables.
func (dc *DossierController) updateSectionRemark(c *gin.Context, tableName string, label string) {
	col, ok := allowedRemarkColumns[tableName]
	if !ok {
		utils.JSONError(c, http.StatusInternalServerError, "Unsupported remark section")
		return
	}

	studentID, recordID, valid := dc.getStudentAndRecordID(c)
	if !valid {
		return
	}

	var req models.UpdateRemarkRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "Invalid request payload")
		return
	}

	exists, err := dc.activeRowExists(tableName, recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to verify "+label+" record")
		return
	}
	if !exists {
		utils.JSONError(c, http.StatusNotFound, label+" record not found")
		return
	}

	query := fmt.Sprintf("UPDATE %s SET %s = ? WHERE id = ? AND student_user_id = ? AND status = 1", tableName, col)
	if _, err := dc.DB.Exec(query, strings.TrimSpace(req.Remark), recordID, studentID); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to update "+label+" remark")
		return
	}

	utils.JSONSuccess(c, http.StatusOK, label+" remark updated", gin.H{
		"id":     recordID,
		"remark": strings.TrimSpace(req.Remark),
	})
}

func nullStringPtr(ns sql.NullString) *string {
	if !ns.Valid {
		return nil
	}
	val := ns.String
	return &val
}

// ============================================================================
// READ + MENTOR REMARK MODULES (04, 05, 06, 07, 12)
// ============================================================================

// Module 04: Attendance Monitoring
func (dc *DossierController) ListAttendance(c *gin.Context) {
	studentID, _, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	rows, err := dc.DB.Query(`
		SELECT id, student_user_id, month, year, percentage, classes_held, classes_attended, COALESCE(remark, ''), created_by, created_at, updated_at
		FROM attendance_monitoring
		WHERE student_user_id = ? AND status = 1
		ORDER BY year DESC, id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load attendance records")
		return
	}
	defer rows.Close()

	list := make([]models.AttendanceRecord, 0)
	for rows.Next() {
		var r models.AttendanceRecord
		if err := rows.Scan(&r.ID, &r.StudentUserID, &r.Month, &r.Year, &r.Percentage, &r.ClassesHeld, &r.ClassesAttended, &r.Remark, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to parse attendance record")
			return
		}
		r.IsLowAttendance = r.Percentage < 75.0
		list = append(list, r)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read attendance")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Attendance fetched", list)
}

func (dc *DossierController) GetAttendance(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var r models.AttendanceRecord
	err := dc.DB.QueryRow(`
		SELECT id, student_user_id, month, year, percentage, classes_held, classes_attended, COALESCE(remark, ''), created_by, created_at, updated_at
		FROM attendance_monitoring
		WHERE id = ? AND student_user_id = ? AND status = 1
		LIMIT 1
	`, recordID, studentID).Scan(&r.ID, &r.StudentUserID, &r.Month, &r.Year, &r.Percentage, &r.ClassesHeld, &r.ClassesAttended, &r.Remark, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		utils.JSONError(c, http.StatusNotFound, "Attendance record not found")
		return
	} else if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load attendance record")
		return
	}
	r.IsLowAttendance = r.Percentage < 75.0
	utils.JSONSuccess(c, http.StatusOK, "Attendance record fetched", r)
}

func (dc *DossierController) UpdateAttendanceRemark(c *gin.Context) {
	dc.updateSectionRemark(c, "attendance_monitoring", "Attendance")
}

// Module 05: Personalized Skill (PS) Support Progress
func (dc *DossierController) ListPSProgress(c *gin.Context) {
	studentID, _, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	rows, err := dc.DB.Query(`
		SELECT id, student_user_id, skill_area, target, progress_percent, COALESCE(support_given, ''), COALESCE(remark, ''), created_by, created_at, updated_at
		FROM ps_support_progress
		WHERE student_user_id = ? AND status = 1
		ORDER BY id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load PS progress records")
		return
	}
	defer rows.Close()

	list := make([]models.PSProgressRecord, 0)
	for rows.Next() {
		var r models.PSProgressRecord
		if err := rows.Scan(&r.ID, &r.StudentUserID, &r.SkillArea, &r.Target, &r.ProgressPercent, &r.SupportGiven, &r.Remark, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to parse PS progress record")
			return
		}
		list = append(list, r)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read PS progress")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "PS progress fetched", list)
}

func (dc *DossierController) GetPSProgress(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var r models.PSProgressRecord
	err := dc.DB.QueryRow(`
		SELECT id, student_user_id, skill_area, target, progress_percent, COALESCE(support_given, ''), COALESCE(remark, ''), created_by, created_at, updated_at
		FROM ps_support_progress
		WHERE id = ? AND student_user_id = ? AND status = 1
		LIMIT 1
	`, recordID, studentID).Scan(&r.ID, &r.StudentUserID, &r.SkillArea, &r.Target, &r.ProgressPercent, &r.SupportGiven, &r.Remark, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		utils.JSONError(c, http.StatusNotFound, "PS progress record not found")
		return
	} else if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load PS progress record")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "PS progress record fetched", r)
}

func (dc *DossierController) UpdatePSRemark(c *gin.Context) {
	dc.updateSectionRemark(c, "ps_support_progress", "PS progress")
}

// Module 06: Reward and Point (RP) Support Progress
func (dc *DossierController) ListRPProgress(c *gin.Context) {
	studentID, _, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	rows, err := dc.DB.Query(`
		SELECT id, student_user_id, points_earned, points_redeemed, period_label, COALESCE(mentor_note, ''), created_by, created_at, updated_at
		FROM rp_support_progress
		WHERE student_user_id = ? AND status = 1
		ORDER BY id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load RP progress records")
		return
	}
	defer rows.Close()

	list := make([]models.RPProgressRecord, 0)
	for rows.Next() {
		var r models.RPProgressRecord
		if err := rows.Scan(&r.ID, &r.StudentUserID, &r.PointsEarned, &r.PointsRedeemed, &r.PeriodLabel, &r.MentorNote, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to parse RP progress record")
			return
		}
		list = append(list, r)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read RP progress")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "RP progress fetched", list)
}

func (dc *DossierController) GetRPProgress(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var r models.RPProgressRecord
	err := dc.DB.QueryRow(`
		SELECT id, student_user_id, points_earned, points_redeemed, period_label, COALESCE(mentor_note, ''), created_by, created_at, updated_at
		FROM rp_support_progress
		WHERE id = ? AND student_user_id = ? AND status = 1
		LIMIT 1
	`, recordID, studentID).Scan(&r.ID, &r.StudentUserID, &r.PointsEarned, &r.PointsRedeemed, &r.PeriodLabel, &r.MentorNote, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		utils.JSONError(c, http.StatusNotFound, "RP progress record not found")
		return
	} else if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load RP progress record")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "RP progress record fetched", r)
}

func (dc *DossierController) UpdateRPNote(c *gin.Context) {
	dc.updateSectionRemark(c, "rp_support_progress", "RP progress")
}

// Module 07: Periodical Test Mark Report
func (dc *DossierController) ListPeriodicalTests(c *gin.Context) {
	studentID, _, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	rows, err := dc.DB.Query(`
		SELECT id, student_user_id, test_name, subject, marks_obtained, max_marks, COALESCE(mentor_remark, ''), created_by, created_at, updated_at
		FROM periodical_test_marks
		WHERE student_user_id = ? AND status = 1
		ORDER BY id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load periodical test marks")
		return
	}
	defer rows.Close()

	list := make([]models.PeriodicalTestRecord, 0)
	for rows.Next() {
		var r models.PeriodicalTestRecord
		if err := rows.Scan(&r.ID, &r.StudentUserID, &r.TestName, &r.Subject, &r.MarksObtained, &r.MaxMarks, &r.MentorRemark, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to parse periodical test mark")
			return
		}
		if r.MaxMarks > 0 {
			r.Percentage = (r.MarksObtained / r.MaxMarks) * 100.0
		}
		list = append(list, r)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read periodical test marks")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Periodical test marks fetched", list)
}

func (dc *DossierController) GetPeriodicalTest(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var r models.PeriodicalTestRecord
	err := dc.DB.QueryRow(`
		SELECT id, student_user_id, test_name, subject, marks_obtained, max_marks, COALESCE(mentor_remark, ''), created_by, created_at, updated_at
		FROM periodical_test_marks
		WHERE id = ? AND student_user_id = ? AND status = 1
		LIMIT 1
	`, recordID, studentID).Scan(&r.ID, &r.StudentUserID, &r.TestName, &r.Subject, &r.MarksObtained, &r.MaxMarks, &r.MentorRemark, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		utils.JSONError(c, http.StatusNotFound, "Periodical test record not found")
		return
	} else if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load periodical test record")
		return
	}
	if r.MaxMarks > 0 {
		r.Percentage = (r.MarksObtained / r.MaxMarks) * 100.0
	}
	utils.JSONSuccess(c, http.StatusOK, "Periodical test record fetched", r)
}

func (dc *DossierController) UpdatePeriodicalTestRemark(c *gin.Context) {
	dc.updateSectionRemark(c, "periodical_test_marks", "Periodical test")
}

// Module 12: Semester Result Analysis
func (dc *DossierController) ListSemesterResults(c *gin.Context) {
	studentID, _, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	rows, err := dc.DB.Query(`
		SELECT id, student_user_id, semester, gpa, cgpa, subjects_failed, COALESCE(analysis_note, ''), created_by, created_at, updated_at
		FROM semester_result_analysis
		WHERE student_user_id = ? AND status = 1
		ORDER BY semester DESC, id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load semester results")
		return
	}
	defer rows.Close()

	list := make([]models.SemesterResultRecord, 0)
	for rows.Next() {
		var r models.SemesterResultRecord
		if err := rows.Scan(&r.ID, &r.StudentUserID, &r.Semester, &r.GPA, &r.CGPA, &r.SubjectsFailed, &r.AnalysisNote, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to parse semester result")
			return
		}
		list = append(list, r)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read semester results")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Semester results fetched", list)
}

func (dc *DossierController) GetSemesterResult(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var r models.SemesterResultRecord
	err := dc.DB.QueryRow(`
		SELECT id, student_user_id, semester, gpa, cgpa, subjects_failed, COALESCE(analysis_note, ''), created_by, created_at, updated_at
		FROM semester_result_analysis
		WHERE id = ? AND student_user_id = ? AND status = 1
		LIMIT 1
	`, recordID, studentID).Scan(&r.ID, &r.StudentUserID, &r.Semester, &r.GPA, &r.CGPA, &r.SubjectsFailed, &r.AnalysisNote, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		utils.JSONError(c, http.StatusNotFound, "Semester result record not found")
		return
	} else if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load semester result record")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Semester result record fetched", r)
}

func (dc *DossierController) UpdateSemesterResultNote(c *gin.Context) {
	dc.updateSectionRemark(c, "semester_result_analysis", "Semester result")
}

// ============================================================================
// SIX MANDATORY FULL-CRUD MODULES (09, 10, 13, 16, 20, 21)
// ============================================================================

// Module 09: Counselling Record
func (dc *DossierController) ListCounselling(c *gin.Context) {
	studentID, _, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	rows, err := dc.DB.Query(`
		SELECT id, student_user_id, DATE_FORMAT(counsel_date, '%Y-%m-%d'), category, notes, COALESCE(followup_action, ''), created_by, created_at, updated_at
		FROM counselling_records
		WHERE student_user_id = ? AND status = 1
		ORDER BY counsel_date DESC, id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load counselling records")
		return
	}
	defer rows.Close()

	list := make([]models.CounsellingRecord, 0)
	for rows.Next() {
		var r models.CounsellingRecord
		if err := rows.Scan(&r.ID, &r.StudentUserID, &r.CounselDate, &r.Category, &r.Notes, &r.FollowupAction, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to parse counselling record")
			return
		}
		list = append(list, r)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read counselling records")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Counselling records fetched", list)
}

func (dc *DossierController) GetCounselling(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var r models.CounsellingRecord
	err := dc.DB.QueryRow(`
		SELECT id, student_user_id, DATE_FORMAT(counsel_date, '%Y-%m-%d'), category, notes, COALESCE(followup_action, ''), created_by, created_at, updated_at
		FROM counselling_records
		WHERE id = ? AND student_user_id = ? AND status = 1
		LIMIT 1
	`, recordID, studentID).Scan(&r.ID, &r.StudentUserID, &r.CounselDate, &r.Category, &r.Notes, &r.FollowupAction, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		utils.JSONError(c, http.StatusNotFound, "Counselling record not found")
		return
	} else if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load counselling record")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Counselling record fetched", r)
}

func (dc *DossierController) CreateCounselling(c *gin.Context) {
	studentID, authorID, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	var req models.CounsellingRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "counsel_date, category, and notes are required")
		return
	}
	counselDate, err := utils.ParseDateString(req.CounselDate, "counsel_date", true)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	res, err := dc.DB.Exec(`
		INSERT INTO counselling_records (student_user_id, counsel_date, category, notes, followup_action, created_by, status)
		VALUES (?, ?, ?, ?, ?, ?, 1)
	`, studentID, counselDate.String, strings.TrimSpace(req.Category), strings.TrimSpace(req.Notes), strings.TrimSpace(req.FollowupAction), authorID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to create counselling record")
		return
	}
	newID, _ := res.LastInsertId()
	utils.JSONSuccess(c, http.StatusCreated, "Counselling record created", gin.H{"id": newID})
}

func (dc *DossierController) UpdateCounselling(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var req models.CounsellingRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "counsel_date, category, and notes are required")
		return
	}
	counselDate, err := utils.ParseDateString(req.CounselDate, "counsel_date", true)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	exists, err := dc.activeRowExists("counselling_records", recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to verify counselling record")
		return
	}
	if !exists {
		utils.JSONError(c, http.StatusNotFound, "Counselling record not found")
		return
	}

	_, err = dc.DB.Exec(`
		UPDATE counselling_records
		SET counsel_date = ?, category = ?, notes = ?, followup_action = ?
		WHERE id = ? AND student_user_id = ? AND status = 1
	`, counselDate.String, strings.TrimSpace(req.Category), strings.TrimSpace(req.Notes), strings.TrimSpace(req.FollowupAction), recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to update counselling record")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Counselling record updated", gin.H{"id": recordID})
}

func (dc *DossierController) DeleteCounselling(c *gin.Context) {
	dc.softDeleteSectionRow(c, "counselling_records", "Counselling")
}

// Module 10: Parent Communication Record
func (dc *DossierController) ListParentCommunications(c *gin.Context) {
	studentID, _, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	rows, err := dc.DB.Query(`
		SELECT id, student_user_id, DATE_FORMAT(contact_date, '%Y-%m-%d'), mode, summary, COALESCE(outcome, ''), created_by, created_at, updated_at
		FROM parent_communications
		WHERE student_user_id = ? AND status = 1
		ORDER BY contact_date DESC, id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load parent communications")
		return
	}
	defer rows.Close()

	list := make([]models.ParentCommunicationRecord, 0)
	for rows.Next() {
		var r models.ParentCommunicationRecord
		if err := rows.Scan(&r.ID, &r.StudentUserID, &r.ContactDate, &r.Mode, &r.Summary, &r.Outcome, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to parse parent communication")
			return
		}
		list = append(list, r)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read parent communications")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Parent communications fetched", list)
}

func (dc *DossierController) GetParentCommunication(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var r models.ParentCommunicationRecord
	err := dc.DB.QueryRow(`
		SELECT id, student_user_id, DATE_FORMAT(contact_date, '%Y-%m-%d'), mode, summary, COALESCE(outcome, ''), created_by, created_at, updated_at
		FROM parent_communications
		WHERE id = ? AND student_user_id = ? AND status = 1
		LIMIT 1
	`, recordID, studentID).Scan(&r.ID, &r.StudentUserID, &r.ContactDate, &r.Mode, &r.Summary, &r.Outcome, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		utils.JSONError(c, http.StatusNotFound, "Parent communication record not found")
		return
	} else if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load parent communication")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Parent communication fetched", r)
}

func (dc *DossierController) CreateParentCommunication(c *gin.Context) {
	studentID, authorID, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	var req models.ParentCommunicationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "contact_date, mode, and summary are required")
		return
	}
	contactDate, err := utils.ParseDateString(req.ContactDate, "contact_date", true)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	if !utils.IsValidEnum(req.Mode, "Call", "SMS", "Meeting") {
		utils.JSONError(c, http.StatusBadRequest, "mode must be one of: Call, SMS, Meeting")
		return
	}

	res, err := dc.DB.Exec(`
		INSERT INTO parent_communications (student_user_id, contact_date, mode, summary, outcome, created_by, status)
		VALUES (?, ?, ?, ?, ?, ?, 1)
	`, studentID, contactDate.String, req.Mode, strings.TrimSpace(req.Summary), strings.TrimSpace(req.Outcome), authorID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to create parent communication")
		return
	}
	newID, _ := res.LastInsertId()
	utils.JSONSuccess(c, http.StatusCreated, "Parent communication created", gin.H{"id": newID})
}

func (dc *DossierController) UpdateParentCommunication(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var req models.ParentCommunicationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "contact_date, mode, and summary are required")
		return
	}
	contactDate, err := utils.ParseDateString(req.ContactDate, "contact_date", true)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	if !utils.IsValidEnum(req.Mode, "Call", "SMS", "Meeting") {
		utils.JSONError(c, http.StatusBadRequest, "mode must be one of: Call, SMS, Meeting")
		return
	}

	exists, err := dc.activeRowExists("parent_communications", recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to verify parent communication")
		return
	}
	if !exists {
		utils.JSONError(c, http.StatusNotFound, "Parent communication record not found")
		return
	}

	_, err = dc.DB.Exec(`
		UPDATE parent_communications
		SET contact_date = ?, mode = ?, summary = ?, outcome = ?
		WHERE id = ? AND student_user_id = ? AND status = 1
	`, contactDate.String, req.Mode, strings.TrimSpace(req.Summary), strings.TrimSpace(req.Outcome), recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to update parent communication")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Parent communication updated", gin.H{"id": recordID})
}

func (dc *DossierController) DeleteParentCommunication(c *gin.Context) {
	dc.softDeleteSectionRow(c, "parent_communications", "Parent communication")
}

// Module 13: Student Arrear Follow-up Record
func (dc *DossierController) ListArrears(c *gin.Context) {
	studentID, _, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	rows, err := dc.DB.Query(`
		SELECT id, student_user_id, subject_code, subject_name, attempts, plan, followup_status, created_by, created_at, updated_at
		FROM arrear_followups
		WHERE student_user_id = ? AND status = 1
		ORDER BY id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load arrear follow-ups")
		return
	}
	defer rows.Close()

	list := make([]models.ArrearFollowupRecord, 0)
	for rows.Next() {
		var r models.ArrearFollowupRecord
		if err := rows.Scan(&r.ID, &r.StudentUserID, &r.SubjectCode, &r.SubjectName, &r.Attempts, &r.Plan, &r.FollowupStatus, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to parse arrear record")
			return
		}
		list = append(list, r)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read arrear follow-ups")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Arrear follow-ups fetched", list)
}

func (dc *DossierController) GetArrear(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var r models.ArrearFollowupRecord
	err := dc.DB.QueryRow(`
		SELECT id, student_user_id, subject_code, subject_name, attempts, plan, followup_status, created_by, created_at, updated_at
		FROM arrear_followups
		WHERE id = ? AND student_user_id = ? AND status = 1
		LIMIT 1
	`, recordID, studentID).Scan(&r.ID, &r.StudentUserID, &r.SubjectCode, &r.SubjectName, &r.Attempts, &r.Plan, &r.FollowupStatus, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		utils.JSONError(c, http.StatusNotFound, "Arrear follow-up record not found")
		return
	} else if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load arrear record")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Arrear follow-up fetched", r)
}

func (dc *DossierController) CreateArrear(c *gin.Context) {
	studentID, authorID, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	var req models.ArrearFollowupRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "subject_code, subject_name, attempts (>=1), plan, and followup_status are required")
		return
	}
	if !utils.IsValidEnum(req.FollowupStatus, "open", "in_progress", "closed") {
		utils.JSONError(c, http.StatusBadRequest, "followup_status must be open, in_progress, or closed")
		return
	}

	res, err := dc.DB.Exec(`
		INSERT INTO arrear_followups (student_user_id, subject_code, subject_name, attempts, plan, followup_status, created_by, status)
		VALUES (?, ?, ?, ?, ?, ?, ?, 1)
	`, studentID, strings.TrimSpace(req.SubjectCode), strings.TrimSpace(req.SubjectName), req.Attempts, strings.TrimSpace(req.Plan), req.FollowupStatus, authorID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to create arrear follow-up")
		return
	}
	newID, _ := res.LastInsertId()
	utils.JSONSuccess(c, http.StatusCreated, "Arrear follow-up created", gin.H{"id": newID})
}

func (dc *DossierController) UpdateArrear(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var req models.ArrearFollowupRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "subject_code, subject_name, attempts (>=1), plan, and followup_status are required")
		return
	}
	if !utils.IsValidEnum(req.FollowupStatus, "open", "in_progress", "closed") {
		utils.JSONError(c, http.StatusBadRequest, "followup_status must be open, in_progress, or closed")
		return
	}

	exists, err := dc.activeRowExists("arrear_followups", recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to verify arrear follow-up")
		return
	}
	if !exists {
		utils.JSONError(c, http.StatusNotFound, "Arrear follow-up record not found")
		return
	}

	_, err = dc.DB.Exec(`
		UPDATE arrear_followups
		SET subject_code = ?, subject_name = ?, attempts = ?, plan = ?, followup_status = ?
		WHERE id = ? AND student_user_id = ? AND status = 1
	`, strings.TrimSpace(req.SubjectCode), strings.TrimSpace(req.SubjectName), req.Attempts, strings.TrimSpace(req.Plan), req.FollowupStatus, recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to update arrear follow-up")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Arrear follow-up updated", gin.H{"id": recordID})
}

func (dc *DossierController) DeleteArrear(c *gin.Context) {
	dc.softDeleteSectionRow(c, "arrear_followups", "Arrear follow-up")
}

// Module 16: Mentor Meeting Minutes Record
func (dc *DossierController) ListMeetingMinutes(c *gin.Context) {
	studentID, _, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	rows, err := dc.DB.Query(`
		SELECT id, student_user_id, DATE_FORMAT(meeting_date, '%Y-%m-%d'), agenda, minutes, COALESCE(next_action, ''), created_by, created_at, updated_at
		FROM mentor_meeting_minutes
		WHERE student_user_id = ? AND status = 1
		ORDER BY meeting_date DESC, id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load meeting minutes")
		return
	}
	defer rows.Close()

	list := make([]models.MeetingMinuteRecord, 0)
	for rows.Next() {
		var r models.MeetingMinuteRecord
		if err := rows.Scan(&r.ID, &r.StudentUserID, &r.MeetingDate, &r.Agenda, &r.Minutes, &r.NextAction, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to parse meeting minute")
			return
		}
		list = append(list, r)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read meeting minutes")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Meeting minutes fetched", list)
}

func (dc *DossierController) GetMeetingMinute(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var r models.MeetingMinuteRecord
	err := dc.DB.QueryRow(`
		SELECT id, student_user_id, DATE_FORMAT(meeting_date, '%Y-%m-%d'), agenda, minutes, COALESCE(next_action, ''), created_by, created_at, updated_at
		FROM mentor_meeting_minutes
		WHERE id = ? AND student_user_id = ? AND status = 1
		LIMIT 1
	`, recordID, studentID).Scan(&r.ID, &r.StudentUserID, &r.MeetingDate, &r.Agenda, &r.Minutes, &r.NextAction, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		utils.JSONError(c, http.StatusNotFound, "Meeting minute record not found")
		return
	} else if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load meeting minute")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Meeting minute fetched", r)
}

func (dc *DossierController) CreateMeetingMinute(c *gin.Context) {
	studentID, authorID, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	var req models.MeetingMinuteRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "meeting_date, agenda, and minutes are required")
		return
	}
	meetingDate, err := utils.ParseDateString(req.MeetingDate, "meeting_date", true)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	res, err := dc.DB.Exec(`
		INSERT INTO mentor_meeting_minutes (student_user_id, meeting_date, agenda, minutes, next_action, created_by, status)
		VALUES (?, ?, ?, ?, ?, ?, 1)
	`, studentID, meetingDate.String, strings.TrimSpace(req.Agenda), strings.TrimSpace(req.Minutes), strings.TrimSpace(req.NextAction), authorID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to create meeting minute")
		return
	}
	newID, _ := res.LastInsertId()
	utils.JSONSuccess(c, http.StatusCreated, "Meeting minute created", gin.H{"id": newID})
}

func (dc *DossierController) UpdateMeetingMinute(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var req models.MeetingMinuteRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "meeting_date, agenda, and minutes are required")
		return
	}
	meetingDate, err := utils.ParseDateString(req.MeetingDate, "meeting_date", true)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	exists, err := dc.activeRowExists("mentor_meeting_minutes", recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to verify meeting minute")
		return
	}
	if !exists {
		utils.JSONError(c, http.StatusNotFound, "Meeting minute record not found")
		return
	}

	_, err = dc.DB.Exec(`
		UPDATE mentor_meeting_minutes
		SET meeting_date = ?, agenda = ?, minutes = ?, next_action = ?
		WHERE id = ? AND student_user_id = ? AND status = 1
	`, meetingDate.String, strings.TrimSpace(req.Agenda), strings.TrimSpace(req.Minutes), strings.TrimSpace(req.NextAction), recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to update meeting minute")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Meeting minute updated", gin.H{"id": recordID})
}

func (dc *DossierController) DeleteMeetingMinute(c *gin.Context) {
	dc.softDeleteSectionRow(c, "mentor_meeting_minutes", "Meeting minute")
}

// Module 20: Career Goal Tracking
func (dc *DossierController) ListCareerGoals(c *gin.Context) {
	studentID, _, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	rows, err := dc.DB.Query(`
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
		r.TargetDate = nullStringPtr(targetDate)
		list = append(list, r)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read career goals")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Career goals fetched", list)
}

func (dc *DossierController) GetCareerGoal(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var r models.CareerGoalRecord
	var targetDate sql.NullString
	err := dc.DB.QueryRow(`
		SELECT id, student_user_id, goal_type, description, DATE_FORMAT(target_date, '%Y-%m-%d'), COALESCE(milestone, ''), goal_status, created_by, created_at, updated_at
		FROM career_goals
		WHERE id = ? AND student_user_id = ? AND status = 1
		LIMIT 1
	`, recordID, studentID).Scan(&r.ID, &r.StudentUserID, &r.GoalType, &r.Description, &targetDate, &r.Milestone, &r.GoalStatus, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		utils.JSONError(c, http.StatusNotFound, "Career goal not found")
		return
	} else if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load career goal")
		return
	}
	r.TargetDate = nullStringPtr(targetDate)
	utils.JSONSuccess(c, http.StatusOK, "Career goal fetched", r)
}

func (dc *DossierController) CreateCareerGoal(c *gin.Context) {
	studentID, authorID, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	var req models.CareerGoalRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "goal_type, description, and goal_status are required")
		return
	}
	if !utils.IsValidEnum(req.GoalType, "Job", "Higher Studies", "Government Job") {
		utils.JSONError(c, http.StatusBadRequest, "goal_type must be Job, Higher Studies, or Government Job")
		return
	}
	if !utils.IsValidEnum(req.GoalStatus, "planned", "in_progress", "achieved", "dropped") {
		utils.JSONError(c, http.StatusBadRequest, "goal_status must be planned, in_progress, achieved, or dropped")
		return
	}
	targetDate, err := utils.ParseDateString(req.TargetDate, "target_date", false)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	res, err := dc.DB.Exec(`
		INSERT INTO career_goals (student_user_id, goal_type, description, target_date, milestone, goal_status, created_by, status)
		VALUES (?, ?, ?, ?, ?, ?, ?, 1)
	`, studentID, req.GoalType, strings.TrimSpace(req.Description), targetDate, strings.TrimSpace(req.Milestone), req.GoalStatus, authorID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to create career goal")
		return
	}
	newID, _ := res.LastInsertId()
	utils.JSONSuccess(c, http.StatusCreated, "Career goal created", gin.H{"id": newID})
}

func (dc *DossierController) UpdateCareerGoal(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var req models.CareerGoalRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "goal_type, description, and goal_status are required")
		return
	}
	if !utils.IsValidEnum(req.GoalType, "Job", "Higher Studies", "Government Job") {
		utils.JSONError(c, http.StatusBadRequest, "goal_type must be Job, Higher Studies, or Government Job")
		return
	}
	if !utils.IsValidEnum(req.GoalStatus, "planned", "in_progress", "achieved", "dropped") {
		utils.JSONError(c, http.StatusBadRequest, "goal_status must be planned, in_progress, achieved, or dropped")
		return
	}
	targetDate, err := utils.ParseDateString(req.TargetDate, "target_date", false)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	exists, err := dc.activeRowExists("career_goals", recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to verify career goal")
		return
	}
	if !exists {
		utils.JSONError(c, http.StatusNotFound, "Career goal not found")
		return
	}

	_, err = dc.DB.Exec(`
		UPDATE career_goals
		SET goal_type = ?, description = ?, target_date = ?, milestone = ?, goal_status = ?
		WHERE id = ? AND student_user_id = ? AND status = 1
	`, req.GoalType, strings.TrimSpace(req.Description), targetDate, strings.TrimSpace(req.Milestone), req.GoalStatus, recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to update career goal")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Career goal updated", gin.H{"id": recordID})
}

func (dc *DossierController) DeleteCareerGoal(c *gin.Context) {
	dc.softDeleteSectionRow(c, "career_goals", "Career goal")
}

// Module 21: Student Development Plan
func (dc *DossierController) ListDevelopmentPlan(c *gin.Context) {
	studentID, _, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	rows, err := dc.DB.Query(`
		SELECT id, student_user_id, title, COALESCE(description, ''), DATE_FORMAT(target_date, '%Y-%m-%d'), progress_percent, plan_status, created_by, created_at, updated_at
		FROM development_plan_items
		WHERE student_user_id = ? AND status = 1
		ORDER BY id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load development plan items")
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
		r.TargetDate = nullStringPtr(targetDate)
		list = append(list, r)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read development plan")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Development plan fetched", list)
}

func (dc *DossierController) GetDevelopmentPlanItem(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var r models.DevelopmentPlanRecord
	var targetDate sql.NullString
	err := dc.DB.QueryRow(`
		SELECT id, student_user_id, title, COALESCE(description, ''), DATE_FORMAT(target_date, '%Y-%m-%d'), progress_percent, plan_status, created_by, created_at, updated_at
		FROM development_plan_items
		WHERE id = ? AND student_user_id = ? AND status = 1
		LIMIT 1
	`, recordID, studentID).Scan(&r.ID, &r.StudentUserID, &r.Title, &r.Description, &targetDate, &r.ProgressPercent, &r.PlanStatus, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		utils.JSONError(c, http.StatusNotFound, "Development plan item not found")
		return
	} else if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load development plan item")
		return
	}
	r.TargetDate = nullStringPtr(targetDate)
	utils.JSONSuccess(c, http.StatusOK, "Development plan item fetched", r)
}

func (dc *DossierController) CreateDevelopmentPlanItem(c *gin.Context) {
	studentID, authorID, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	var req models.DevelopmentPlanRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "title, progress_percent (0-100), and plan_status are required")
		return
	}
	if !utils.IsValidEnum(req.PlanStatus, "planned", "in_progress", "achieved", "dropped") {
		utils.JSONError(c, http.StatusBadRequest, "plan_status must be planned, in_progress, achieved, or dropped")
		return
	}
	targetDate, err := utils.ParseDateString(req.TargetDate, "target_date", false)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	res, err := dc.DB.Exec(`
		INSERT INTO development_plan_items (student_user_id, title, description, target_date, progress_percent, plan_status, created_by, status)
		VALUES (?, ?, ?, ?, ?, ?, ?, 1)
	`, studentID, strings.TrimSpace(req.Title), strings.TrimSpace(req.Description), targetDate, req.ProgressPercent, req.PlanStatus, authorID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to create development plan item")
		return
	}
	newID, _ := res.LastInsertId()
	utils.JSONSuccess(c, http.StatusCreated, "Development plan item created", gin.H{"id": newID})
}

func (dc *DossierController) UpdateDevelopmentPlanItem(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var req models.DevelopmentPlanRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "title, progress_percent (0-100), and plan_status are required")
		return
	}
	if !utils.IsValidEnum(req.PlanStatus, "planned", "in_progress", "achieved", "dropped") {
		utils.JSONError(c, http.StatusBadRequest, "plan_status must be planned, in_progress, achieved, or dropped")
		return
	}
	targetDate, err := utils.ParseDateString(req.TargetDate, "target_date", false)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	exists, err := dc.activeRowExists("development_plan_items", recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to verify development plan item")
		return
	}
	if !exists {
		utils.JSONError(c, http.StatusNotFound, "Development plan item not found")
		return
	}

	_, err = dc.DB.Exec(`
		UPDATE development_plan_items
		SET title = ?, description = ?, target_date = ?, progress_percent = ?, plan_status = ?
		WHERE id = ? AND student_user_id = ? AND status = 1
	`, strings.TrimSpace(req.Title), strings.TrimSpace(req.Description), targetDate, req.ProgressPercent, req.PlanStatus, recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to update development plan item")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Development plan item updated", gin.H{"id": recordID})
}

func (dc *DossierController) DeleteDevelopmentPlanItem(c *gin.Context) {
	dc.softDeleteSectionRow(c, "development_plan_items", "Development plan item")
}

