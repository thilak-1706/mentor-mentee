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

// ============================================================================
// WORKFLOW & ADDITIONAL DOSSIER MODULES (08, 11, 14, 15, 17, 18, 19)
// ============================================================================

// Module 08: Slow Learner Identification
func (dc *DossierController) ListSlowLearners(c *gin.Context) {
	studentID, _, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	rows, err := dc.DB.Query(`
		SELECT id, student_user_id, reason, DATE_FORMAT(identification_date, '%Y-%m-%d'), support_plan, DATE_FORMAT(review_date, '%Y-%m-%d'), record_status, created_by, created_at, updated_at
		FROM slow_learner_records
		WHERE student_user_id = ? AND status = 1
		ORDER BY identification_date DESC, id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load slow learner records")
		return
	}
	defer rows.Close()

	list := make([]models.SlowLearnerRecord, 0)
	for rows.Next() {
		var r models.SlowLearnerRecord
		var reviewDate sql.NullString
		if err := rows.Scan(&r.ID, &r.StudentUserID, &r.Reason, &r.IdentificationDate, &r.SupportPlan, &reviewDate, &r.RecordStatus, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to parse slow learner record")
			return
		}
		r.ReviewDate = nullStringPtr(reviewDate)
		list = append(list, r)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read slow learner records")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Slow learner records fetched", list)
}

func (dc *DossierController) GetSlowLearner(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var r models.SlowLearnerRecord
	var reviewDate sql.NullString
	err := dc.DB.QueryRow(`
		SELECT id, student_user_id, reason, DATE_FORMAT(identification_date, '%Y-%m-%d'), support_plan, DATE_FORMAT(review_date, '%Y-%m-%d'), record_status, created_by, created_at, updated_at
		FROM slow_learner_records
		WHERE id = ? AND student_user_id = ? AND status = 1
		LIMIT 1
	`, recordID, studentID).Scan(&r.ID, &r.StudentUserID, &r.Reason, &r.IdentificationDate, &r.SupportPlan, &reviewDate, &r.RecordStatus, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		utils.JSONError(c, http.StatusNotFound, "Slow learner record not found")
		return
	} else if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load slow learner record")
		return
	}
	r.ReviewDate = nullStringPtr(reviewDate)
	utils.JSONSuccess(c, http.StatusOK, "Slow learner record fetched", r)
}

func (dc *DossierController) CreateSlowLearner(c *gin.Context) {
	studentID, authorID, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	var req models.SlowLearnerRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "reason, identification_date, support_plan, and record_status are required")
		return
	}
	if !utils.IsValidEnum(req.RecordStatus, "open", "in_progress", "closed") {
		utils.JSONError(c, http.StatusBadRequest, "record_status must be open, in_progress, or closed")
		return
	}
	idDate, err := utils.ParseDateString(req.IdentificationDate, "identification_date", true)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	reviewDate, err := utils.ParseDateString(req.ReviewDate, "review_date", false)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	res, err := dc.DB.Exec(`
		INSERT INTO slow_learner_records (student_user_id, reason, identification_date, support_plan, review_date, record_status, created_by, status)
		VALUES (?, ?, ?, ?, ?, ?, ?, 1)
	`, studentID, strings.TrimSpace(req.Reason), idDate.String, strings.TrimSpace(req.SupportPlan), reviewDate, req.RecordStatus, authorID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to create slow learner record")
		return
	}
	newID, _ := res.LastInsertId()
	utils.JSONSuccess(c, http.StatusCreated, "Slow learner record created", gin.H{"id": newID})
}

func (dc *DossierController) UpdateSlowLearner(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var req models.SlowLearnerRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "reason, identification_date, support_plan, and record_status are required")
		return
	}
	if !utils.IsValidEnum(req.RecordStatus, "open", "in_progress", "closed") {
		utils.JSONError(c, http.StatusBadRequest, "record_status must be open, in_progress, or closed")
		return
	}
	idDate, err := utils.ParseDateString(req.IdentificationDate, "identification_date", true)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	reviewDate, err := utils.ParseDateString(req.ReviewDate, "review_date", false)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	exists, err := dc.activeRowExists("slow_learner_records", recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to verify slow learner record")
		return
	}
	if !exists {
		utils.JSONError(c, http.StatusNotFound, "Slow learner record not found")
		return
	}

	_, err = dc.DB.Exec(`
		UPDATE slow_learner_records
		SET reason = ?, identification_date = ?, support_plan = ?, review_date = ?, record_status = ?
		WHERE id = ? AND student_user_id = ? AND status = 1
	`, strings.TrimSpace(req.Reason), idDate.String, strings.TrimSpace(req.SupportPlan), reviewDate, req.RecordStatus, recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to update slow learner record")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Slow learner record updated", gin.H{"id": recordID})
}

func (dc *DossierController) DeleteSlowLearner(c *gin.Context) {
	dc.softDeleteSectionRow(c, "slow_learner_records", "Slow learner")
}

// Module 11: Parental Visit to College
func (dc *DossierController) ListParentalVisits(c *gin.Context) {
	studentID, _, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	rows, err := dc.DB.Query(`
		SELECT id, student_user_id, DATE_FORMAT(visit_date, '%Y-%m-%d'), visitor_name, relation, purpose, COALESCE(remarks, ''), created_by, created_at, updated_at
		FROM parental_visits
		WHERE student_user_id = ? AND status = 1
		ORDER BY visit_date DESC, id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load parental visits")
		return
	}
	defer rows.Close()

	list := make([]models.ParentalVisitRecord, 0)
	for rows.Next() {
		var r models.ParentalVisitRecord
		if err := rows.Scan(&r.ID, &r.StudentUserID, &r.VisitDate, &r.VisitorName, &r.Relation, &r.Purpose, &r.Remarks, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to parse parental visit")
			return
		}
		list = append(list, r)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read parental visits")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Parental visits fetched", list)
}

func (dc *DossierController) GetParentalVisit(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var r models.ParentalVisitRecord
	err := dc.DB.QueryRow(`
		SELECT id, student_user_id, DATE_FORMAT(visit_date, '%Y-%m-%d'), visitor_name, relation, purpose, COALESCE(remarks, ''), created_by, created_at, updated_at
		FROM parental_visits
		WHERE id = ? AND student_user_id = ? AND status = 1
		LIMIT 1
	`, recordID, studentID).Scan(&r.ID, &r.StudentUserID, &r.VisitDate, &r.VisitorName, &r.Relation, &r.Purpose, &r.Remarks, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		utils.JSONError(c, http.StatusNotFound, "Parental visit record not found")
		return
	} else if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load parental visit")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Parental visit fetched", r)
}

func (dc *DossierController) CreateParentalVisit(c *gin.Context) {
	studentID, authorID, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	var req models.ParentalVisitRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "visit_date, visitor_name, relation, and purpose are required")
		return
	}
	visitDate, err := utils.ParseDateString(req.VisitDate, "visit_date", true)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	res, err := dc.DB.Exec(`
		INSERT INTO parental_visits (student_user_id, visit_date, visitor_name, relation, purpose, remarks, created_by, status)
		VALUES (?, ?, ?, ?, ?, ?, ?, 1)
	`, studentID, visitDate.String, strings.TrimSpace(req.VisitorName), strings.TrimSpace(req.Relation), strings.TrimSpace(req.Purpose), strings.TrimSpace(req.Remarks), authorID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to create parental visit")
		return
	}
	newID, _ := res.LastInsertId()
	utils.JSONSuccess(c, http.StatusCreated, "Parental visit recorded", gin.H{"id": newID})
}

func (dc *DossierController) UpdateParentalVisit(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var req models.ParentalVisitRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "visit_date, visitor_name, relation, and purpose are required")
		return
	}
	visitDate, err := utils.ParseDateString(req.VisitDate, "visit_date", true)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	exists, err := dc.activeRowExists("parental_visits", recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to verify parental visit")
		return
	}
	if !exists {
		utils.JSONError(c, http.StatusNotFound, "Parental visit record not found")
		return
	}

	_, err = dc.DB.Exec(`
		UPDATE parental_visits
		SET visit_date = ?, visitor_name = ?, relation = ?, purpose = ?, remarks = ?
		WHERE id = ? AND student_user_id = ? AND status = 1
	`, visitDate.String, strings.TrimSpace(req.VisitorName), strings.TrimSpace(req.Relation), strings.TrimSpace(req.Purpose), strings.TrimSpace(req.Remarks), recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to update parental visit")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Parental visit updated", gin.H{"id": recordID})
}

func (dc *DossierController) DeleteParentalVisit(c *gin.Context) {
	dc.softDeleteSectionRow(c, "parental_visits", "Parental visit")
}

// Module 14: Student Achievement Record
func (dc *DossierController) ListAchievements(c *gin.Context) {
	studentID, _, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	rows, err := dc.DB.Query(`
		SELECT id, student_user_id, title, DATE_FORMAT(achievement_date, '%Y-%m-%d'), level, COALESCE(description, ''), created_by, created_at, updated_at
		FROM achievements
		WHERE student_user_id = ? AND status = 1
		ORDER BY achievement_date DESC, id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load achievements")
		return
	}
	defer rows.Close()

	list := make([]models.AchievementRecord, 0)
	for rows.Next() {
		var r models.AchievementRecord
		if err := rows.Scan(&r.ID, &r.StudentUserID, &r.Title, &r.AchievementDate, &r.Level, &r.Description, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to parse achievement")
			return
		}
		list = append(list, r)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read achievements")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Achievements fetched", list)
}

func (dc *DossierController) GetAchievement(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var r models.AchievementRecord
	err := dc.DB.QueryRow(`
		SELECT id, student_user_id, title, DATE_FORMAT(achievement_date, '%Y-%m-%d'), level, COALESCE(description, ''), created_by, created_at, updated_at
		FROM achievements
		WHERE id = ? AND student_user_id = ? AND status = 1
		LIMIT 1
	`, recordID, studentID).Scan(&r.ID, &r.StudentUserID, &r.Title, &r.AchievementDate, &r.Level, &r.Description, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		utils.JSONError(c, http.StatusNotFound, "Achievement record not found")
		return
	} else if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load achievement")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Achievement fetched", r)
}

func (dc *DossierController) CreateAchievement(c *gin.Context) {
	studentID, authorID, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	var req models.AchievementRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "title, achievement_date, and level are required")
		return
	}
	if !utils.IsValidEnum(req.Level, "Department", "College", "National") {
		utils.JSONError(c, http.StatusBadRequest, "level must be Department, College, or National")
		return
	}
	achDate, err := utils.ParseDateString(req.AchievementDate, "achievement_date", true)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	res, err := dc.DB.Exec(`
		INSERT INTO achievements (student_user_id, title, achievement_date, level, description, created_by, status)
		VALUES (?, ?, ?, ?, ?, ?, 1)
	`, studentID, strings.TrimSpace(req.Title), achDate.String, req.Level, strings.TrimSpace(req.Description), authorID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to create achievement")
		return
	}
	newID, _ := res.LastInsertId()
	utils.JSONSuccess(c, http.StatusCreated, "Achievement created", gin.H{"id": newID})
}

func (dc *DossierController) UpdateAchievement(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var req models.AchievementRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "title, achievement_date, and level are required")
		return
	}
	if !utils.IsValidEnum(req.Level, "Department", "College", "National") {
		utils.JSONError(c, http.StatusBadRequest, "level must be Department, College, or National")
		return
	}
	achDate, err := utils.ParseDateString(req.AchievementDate, "achievement_date", true)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	exists, err := dc.activeRowExists("achievements", recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to verify achievement")
		return
	}
	if !exists {
		utils.JSONError(c, http.StatusNotFound, "Achievement record not found")
		return
	}

	_, err = dc.DB.Exec(`
		UPDATE achievements
		SET title = ?, achievement_date = ?, level = ?, description = ?
		WHERE id = ? AND student_user_id = ? AND status = 1
	`, strings.TrimSpace(req.Title), achDate.String, req.Level, strings.TrimSpace(req.Description), recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to update achievement")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Achievement updated", gin.H{"id": recordID})
}

func (dc *DossierController) DeleteAchievement(c *gin.Context) {
	dc.softDeleteSectionRow(c, "achievements", "Achievement")
}

// Module 15: Internship / Placement Details
func (dc *DossierController) ListInternships(c *gin.Context) {
	studentID, _, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	rows, err := dc.DB.Query(`
		SELECT id, student_user_id, company, role_title, DATE_FORMAT(start_date, '%Y-%m-%d'), DATE_FORMAT(end_date, '%Y-%m-%d'), placement_status, created_by, created_at, updated_at
		FROM internship_placement
		WHERE student_user_id = ? AND status = 1
		ORDER BY start_date DESC, id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load internship records")
		return
	}
	defer rows.Close()

	list := make([]models.InternshipRecord, 0)
	for rows.Next() {
		var r models.InternshipRecord
		var endDate sql.NullString
		if err := rows.Scan(&r.ID, &r.StudentUserID, &r.Company, &r.RoleTitle, &r.StartDate, &endDate, &r.PlacementStatus, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to parse internship record")
			return
		}
		r.EndDate = nullStringPtr(endDate)
		list = append(list, r)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read internships")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Internships fetched", list)
}

func (dc *DossierController) GetInternship(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var r models.InternshipRecord
	var endDate sql.NullString
	err := dc.DB.QueryRow(`
		SELECT id, student_user_id, company, role_title, DATE_FORMAT(start_date, '%Y-%m-%d'), DATE_FORMAT(end_date, '%Y-%m-%d'), placement_status, created_by, created_at, updated_at
		FROM internship_placement
		WHERE id = ? AND student_user_id = ? AND status = 1
		LIMIT 1
	`, recordID, studentID).Scan(&r.ID, &r.StudentUserID, &r.Company, &r.RoleTitle, &r.StartDate, &endDate, &r.PlacementStatus, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		utils.JSONError(c, http.StatusNotFound, "Internship record not found")
		return
	} else if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load internship record")
		return
	}
	r.EndDate = nullStringPtr(endDate)
	utils.JSONSuccess(c, http.StatusOK, "Internship record fetched", r)
}

func (dc *DossierController) CreateInternship(c *gin.Context) {
	studentID, authorID, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	var req models.InternshipRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "company, role_title, start_date, and placement_status are required")
		return
	}
	if !utils.IsValidEnum(req.PlacementStatus, "Applied", "Joined", "Completed") {
		utils.JSONError(c, http.StatusBadRequest, "placement_status must be Applied, Joined, or Completed")
		return
	}
	startDate, err := utils.ParseDateString(req.StartDate, "start_date", true)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	endDate, err := utils.ParseDateString(req.EndDate, "end_date", false)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	res, err := dc.DB.Exec(`
		INSERT INTO internship_placement (student_user_id, company, role_title, start_date, end_date, placement_status, created_by, status)
		VALUES (?, ?, ?, ?, ?, ?, ?, 1)
	`, studentID, strings.TrimSpace(req.Company), strings.TrimSpace(req.RoleTitle), startDate.String, endDate, req.PlacementStatus, authorID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to create internship record")
		return
	}
	newID, _ := res.LastInsertId()
	utils.JSONSuccess(c, http.StatusCreated, "Internship record created", gin.H{"id": newID})
}

func (dc *DossierController) UpdateInternship(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var req models.InternshipRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "company, role_title, start_date, and placement_status are required")
		return
	}
	if !utils.IsValidEnum(req.PlacementStatus, "Applied", "Joined", "Completed") {
		utils.JSONError(c, http.StatusBadRequest, "placement_status must be Applied, Joined, or Completed")
		return
	}
	startDate, err := utils.ParseDateString(req.StartDate, "start_date", true)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	endDate, err := utils.ParseDateString(req.EndDate, "end_date", false)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	exists, err := dc.activeRowExists("internship_placement", recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to verify internship record")
		return
	}
	if !exists {
		utils.JSONError(c, http.StatusNotFound, "Internship record not found")
		return
	}

	_, err = dc.DB.Exec(`
		UPDATE internship_placement
		SET company = ?, role_title = ?, start_date = ?, end_date = ?, placement_status = ?
		WHERE id = ? AND student_user_id = ? AND status = 1
	`, strings.TrimSpace(req.Company), strings.TrimSpace(req.RoleTitle), startDate.String, endDate, req.PlacementStatus, recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to update internship record")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Internship record updated", gin.H{"id": recordID})
}

func (dc *DossierController) DeleteInternship(c *gin.Context) {
	dc.softDeleteSectionRow(c, "internship_placement", "Internship")
}

// Module 17: Student Dress Code / Attire Follow-up
func (dc *DossierController) ListDressCode(c *gin.Context) {
	studentID, _, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	rows, err := dc.DB.Query(`
		SELECT id, student_user_id, DATE_FORMAT(incident_date, '%Y-%m-%d'), observation, COALESCE(action_taken, ''), followup_status, created_by, created_at, updated_at
		FROM dress_code_followups
		WHERE student_user_id = ? AND status = 1
		ORDER BY incident_date DESC, id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load dress code records")
		return
	}
	defer rows.Close()

	list := make([]models.DressCodeRecord, 0)
	for rows.Next() {
		var r models.DressCodeRecord
		if err := rows.Scan(&r.ID, &r.StudentUserID, &r.IncidentDate, &r.Observation, &r.ActionTaken, &r.FollowupStatus, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to parse dress code record")
			return
		}
		list = append(list, r)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read dress code records")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Dress code records fetched", list)
}

func (dc *DossierController) GetDressCode(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var r models.DressCodeRecord
	err := dc.DB.QueryRow(`
		SELECT id, student_user_id, DATE_FORMAT(incident_date, '%Y-%m-%d'), observation, COALESCE(action_taken, ''), followup_status, created_by, created_at, updated_at
		FROM dress_code_followups
		WHERE id = ? AND student_user_id = ? AND status = 1
		LIMIT 1
	`, recordID, studentID).Scan(&r.ID, &r.StudentUserID, &r.IncidentDate, &r.Observation, &r.ActionTaken, &r.FollowupStatus, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		utils.JSONError(c, http.StatusNotFound, "Dress code record not found")
		return
	} else if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load dress code record")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Dress code record fetched", r)
}

func (dc *DossierController) CreateDressCode(c *gin.Context) {
	studentID, authorID, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	var req models.DressCodeRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "incident_date, observation, and followup_status are required")
		return
	}
	if !utils.IsValidEnum(req.FollowupStatus, "open", "in_progress", "closed") {
		utils.JSONError(c, http.StatusBadRequest, "followup_status must be open, in_progress, or closed")
		return
	}
	incidentDate, err := utils.ParseDateString(req.IncidentDate, "incident_date", true)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	res, err := dc.DB.Exec(`
		INSERT INTO dress_code_followups (student_user_id, incident_date, observation, action_taken, followup_status, created_by, status)
		VALUES (?, ?, ?, ?, ?, ?, 1)
	`, studentID, incidentDate.String, strings.TrimSpace(req.Observation), strings.TrimSpace(req.ActionTaken), req.FollowupStatus, authorID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to create dress code record")
		return
	}
	newID, _ := res.LastInsertId()
	utils.JSONSuccess(c, http.StatusCreated, "Dress code record created", gin.H{"id": newID})
}

func (dc *DossierController) UpdateDressCode(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var req models.DressCodeRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "incident_date, observation, and followup_status are required")
		return
	}
	if !utils.IsValidEnum(req.FollowupStatus, "open", "in_progress", "closed") {
		utils.JSONError(c, http.StatusBadRequest, "followup_status must be open, in_progress, or closed")
		return
	}
	incidentDate, err := utils.ParseDateString(req.IncidentDate, "incident_date", true)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	exists, err := dc.activeRowExists("dress_code_followups", recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to verify dress code record")
		return
	}
	if !exists {
		utils.JSONError(c, http.StatusNotFound, "Dress code record not found")
		return
	}

	_, err = dc.DB.Exec(`
		UPDATE dress_code_followups
		SET incident_date = ?, observation = ?, action_taken = ?, followup_status = ?
		WHERE id = ? AND student_user_id = ? AND status = 1
	`, incidentDate.String, strings.TrimSpace(req.Observation), strings.TrimSpace(req.ActionTaken), req.FollowupStatus, recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to update dress code record")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Dress code record updated", gin.H{"id": recordID})
}

func (dc *DossierController) DeleteDressCode(c *gin.Context) {
	dc.softDeleteSectionRow(c, "dress_code_followups", "Dress code")
}

// Module 18: Student Discipline Monitoring Record
func (dc *DossierController) ListDiscipline(c *gin.Context) {
	studentID, _, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	rows, err := dc.DB.Query(`
		SELECT id, student_user_id, DATE_FORMAT(incident_date, '%Y-%m-%d'), severity, description, COALESCE(action_taken, ''), followup_status, created_by, created_at, updated_at
		FROM discipline_records
		WHERE student_user_id = ? AND status = 1
		ORDER BY incident_date DESC, id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load discipline records")
		return
	}
	defer rows.Close()

	list := make([]models.DisciplineRecord, 0)
	for rows.Next() {
		var r models.DisciplineRecord
		if err := rows.Scan(&r.ID, &r.StudentUserID, &r.IncidentDate, &r.Severity, &r.Description, &r.ActionTaken, &r.FollowupStatus, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to parse discipline record")
			return
		}
		list = append(list, r)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read discipline records")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Discipline records fetched", list)
}

func (dc *DossierController) GetDiscipline(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var r models.DisciplineRecord
	err := dc.DB.QueryRow(`
		SELECT id, student_user_id, DATE_FORMAT(incident_date, '%Y-%m-%d'), severity, description, COALESCE(action_taken, ''), followup_status, created_by, created_at, updated_at
		FROM discipline_records
		WHERE id = ? AND student_user_id = ? AND status = 1
		LIMIT 1
	`, recordID, studentID).Scan(&r.ID, &r.StudentUserID, &r.IncidentDate, &r.Severity, &r.Description, &r.ActionTaken, &r.FollowupStatus, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		utils.JSONError(c, http.StatusNotFound, "Discipline record not found")
		return
	} else if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load discipline record")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Discipline record fetched", r)
}

func (dc *DossierController) CreateDiscipline(c *gin.Context) {
	studentID, authorID, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	var req models.DisciplineRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "incident_date, severity, description, and followup_status are required")
		return
	}
	if !utils.IsValidEnum(req.Severity, "Low", "Medium", "High") {
		utils.JSONError(c, http.StatusBadRequest, "severity must be Low, Medium, or High")
		return
	}
	if !utils.IsValidEnum(req.FollowupStatus, "open", "in_progress", "closed") {
		utils.JSONError(c, http.StatusBadRequest, "followup_status must be open, in_progress, or closed")
		return
	}
	incidentDate, err := utils.ParseDateString(req.IncidentDate, "incident_date", true)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	res, err := dc.DB.Exec(`
		INSERT INTO discipline_records (student_user_id, incident_date, severity, description, action_taken, followup_status, created_by, status)
		VALUES (?, ?, ?, ?, ?, ?, ?, 1)
	`, studentID, incidentDate.String, req.Severity, strings.TrimSpace(req.Description), strings.TrimSpace(req.ActionTaken), req.FollowupStatus, authorID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to create discipline record")
		return
	}
	newID, _ := res.LastInsertId()
	utils.JSONSuccess(c, http.StatusCreated, "Discipline record created", gin.H{"id": newID})
}

func (dc *DossierController) UpdateDiscipline(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var req models.DisciplineRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "incident_date, severity, description, and followup_status are required")
		return
	}
	if !utils.IsValidEnum(req.Severity, "Low", "Medium", "High") {
		utils.JSONError(c, http.StatusBadRequest, "severity must be Low, Medium, or High")
		return
	}
	if !utils.IsValidEnum(req.FollowupStatus, "open", "in_progress", "closed") {
		utils.JSONError(c, http.StatusBadRequest, "followup_status must be open, in_progress, or closed")
		return
	}
	incidentDate, err := utils.ParseDateString(req.IncidentDate, "incident_date", true)
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	exists, err := dc.activeRowExists("discipline_records", recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to verify discipline record")
		return
	}
	if !exists {
		utils.JSONError(c, http.StatusNotFound, "Discipline record not found")
		return
	}

	_, err = dc.DB.Exec(`
		UPDATE discipline_records
		SET incident_date = ?, severity = ?, description = ?, action_taken = ?, followup_status = ?
		WHERE id = ? AND student_user_id = ? AND status = 1
	`, incidentDate.String, req.Severity, strings.TrimSpace(req.Description), strings.TrimSpace(req.ActionTaken), req.FollowupStatus, recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to update discipline record")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Discipline record updated", gin.H{"id": recordID})
}

func (dc *DossierController) DeleteDiscipline(c *gin.Context) {
	dc.softDeleteSectionRow(c, "discipline_records", "Discipline")
}

// Module 19: Scholarship / Financial Support Monitoring
func (dc *DossierController) ListScholarships(c *gin.Context) {
	studentID, _, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	rows, err := dc.DB.Query(`
		SELECT id, student_user_id, scheme_name, amount, period_label, docs_status, COALESCE(mentor_note, ''), created_by, created_at, updated_at
		FROM scholarship_monitoring
		WHERE student_user_id = ? AND status = 1
		ORDER BY id DESC
	`, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load scholarship records")
		return
	}
	defer rows.Close()

	list := make([]models.ScholarshipRecord, 0)
	for rows.Next() {
		var r models.ScholarshipRecord
		if err := rows.Scan(&r.ID, &r.StudentUserID, &r.SchemeName, &r.Amount, &r.PeriodLabel, &r.DocsStatus, &r.MentorNote, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt); err != nil {
			utils.JSONError(c, http.StatusInternalServerError, "Failed to parse scholarship record")
			return
		}
		list = append(list, r)
	}
	if err := rows.Err(); err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to read scholarship records")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Scholarship records fetched", list)
}

func (dc *DossierController) GetScholarship(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var r models.ScholarshipRecord
	err := dc.DB.QueryRow(`
		SELECT id, student_user_id, scheme_name, amount, period_label, docs_status, COALESCE(mentor_note, ''), created_by, created_at, updated_at
		FROM scholarship_monitoring
		WHERE id = ? AND student_user_id = ? AND status = 1
		LIMIT 1
	`, recordID, studentID).Scan(&r.ID, &r.StudentUserID, &r.SchemeName, &r.Amount, &r.PeriodLabel, &r.DocsStatus, &r.MentorNote, &r.CreatedBy, &r.CreatedAt, &r.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		utils.JSONError(c, http.StatusNotFound, "Scholarship record not found")
		return
	} else if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load scholarship record")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Scholarship record fetched", r)
}

func (dc *DossierController) CreateScholarship(c *gin.Context) {
	studentID, authorID, ok := dc.getStudentAndAuthor(c)
	if !ok {
		return
	}
	var req models.ScholarshipRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "scheme_name, amount (>=0), period_label, and docs_status are required")
		return
	}
	if !utils.IsValidEnum(req.DocsStatus, "Pending", "Submitted", "Verified") {
		utils.JSONError(c, http.StatusBadRequest, "docs_status must be Pending, Submitted, or Verified")
		return
	}

	res, err := dc.DB.Exec(`
		INSERT INTO scholarship_monitoring (student_user_id, scheme_name, amount, period_label, docs_status, mentor_note, created_by, status)
		VALUES (?, ?, ?, ?, ?, ?, ?, 1)
	`, studentID, strings.TrimSpace(req.SchemeName), req.Amount, strings.TrimSpace(req.PeriodLabel), req.DocsStatus, strings.TrimSpace(req.MentorNote), authorID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to create scholarship record")
		return
	}
	newID, _ := res.LastInsertId()
	utils.JSONSuccess(c, http.StatusCreated, "Scholarship record created", gin.H{"id": newID})
}

func (dc *DossierController) UpdateScholarship(c *gin.Context) {
	studentID, recordID, ok := dc.getStudentAndRecordID(c)
	if !ok {
		return
	}
	var req models.ScholarshipRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "scheme_name, amount (>=0), period_label, and docs_status are required")
		return
	}
	if !utils.IsValidEnum(req.DocsStatus, "Pending", "Submitted", "Verified") {
		utils.JSONError(c, http.StatusBadRequest, "docs_status must be Pending, Submitted, or Verified")
		return
	}

	exists, err := dc.activeRowExists("scholarship_monitoring", recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to verify scholarship record")
		return
	}
	if !exists {
		utils.JSONError(c, http.StatusNotFound, "Scholarship record not found")
		return
	}

	_, err = dc.DB.Exec(`
		UPDATE scholarship_monitoring
		SET scheme_name = ?, amount = ?, period_label = ?, docs_status = ?, mentor_note = ?
		WHERE id = ? AND student_user_id = ? AND status = 1
	`, strings.TrimSpace(req.SchemeName), req.Amount, strings.TrimSpace(req.PeriodLabel), req.DocsStatus, strings.TrimSpace(req.MentorNote), recordID, studentID)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to update scholarship record")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Scholarship record updated", gin.H{"id": recordID})
}

func (dc *DossierController) DeleteScholarship(c *gin.Context) {
	dc.softDeleteSectionRow(c, "scholarship_monitoring", "Scholarship")
}

