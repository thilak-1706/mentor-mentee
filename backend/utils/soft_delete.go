package utils

import (
	"database/sql"
	"fmt"
)

// allowedDossierTables prevents SQL injection when soft-deleting by table name.
var allowedDossierTables = map[string]bool{
	"attendance_monitoring":    true,
	"ps_support_progress":      true,
	"rp_support_progress":      true,
	"periodical_test_marks":    true,
	"slow_learner_records":     true,
	"counselling_records":      true,
	"parent_communications":    true,
	"parental_visits":          true,
	"semester_result_analysis": true,
	"arrear_followups":         true,
	"achievements":             true,
	"internship_placement":     true,
	"mentor_meeting_minutes":   true,
	"dress_code_followups":     true,
	"discipline_records":       true,
	"scholarship_monitoring":   true,
	"career_goals":             true,
	"development_plan_items":   true,
}

// SoftDeleteStudentRecord sets status = 0 on an active dossier row belonging to studentID.
// Returns (false, nil) if no matching active row exists (so the controller returns 404).
func SoftDeleteStudentRecord(db *sql.DB, tableName string, recordID uint64, studentID uint64) (bool, error) {
	if !allowedDossierTables[tableName] {
		return false, fmt.Errorf("invalid dossier table: %s", tableName)
	}

	query := fmt.Sprintf(
		"UPDATE %s SET status = 0 WHERE id = ? AND student_user_id = ? AND status = 1",
		tableName,
	)
	result, err := db.Exec(query, recordID, studentID)
	if err != nil {
		return false, err
	}

	rows, err := result.RowsAffected()
	if err != nil {
		return false, err
	}
	return rows > 0, nil
}

