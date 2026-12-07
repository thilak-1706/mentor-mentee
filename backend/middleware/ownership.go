package middleware

import (
	"database/sql"
	"errors"
	"net/http"

	"mentor-mentee-backend/utils"

	"github.com/gin-gonic/gin"
)

const ContextStudentIDKey = "validatedStudentID"

// AssertMentorOwnsStudent checks whether an active mapping exists in mentor_mentee_map
// between mentorId and studentId (both users must also be active).
func AssertMentorOwnsStudent(db *sql.DB, mentorID uint64, studentID uint64) (bool, error) {
	if db == nil || mentorID == 0 || studentID == 0 {
		return false, nil
	}

	var exists int
	query := `
		SELECT 1
		FROM mentor_mentee_map m
		INNER JOIN users s ON s.id = m.student_user_id AND s.role = 'student' AND s.status = 1
		WHERE m.mentor_user_id = ?
		  AND m.student_user_id = ?
		  AND m.status = 1
		LIMIT 1
	`
	err := db.QueryRow(query, mentorID, studentID).Scan(&exists)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return false, nil
		}
		return false, err
	}
	return true, nil
}

// StudentExists verifies that an active student user exists in the database.
func StudentExists(db *sql.DB, studentID uint64) (bool, error) {
	if db == nil || studentID == 0 {
		return false, nil
	}

	var exists int
	query := `SELECT 1 FROM users WHERE id = ? AND role = 'student' AND status = 1 LIMIT 1`
	err := db.QueryRow(query, studentID).Scan(&exists)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return false, nil
		}
		return false, err
	}
	return true, nil
}

// RequireStudentAccess enforces ID validation and IDOR ownership protection on all
// /mentor/mentees/:studentId/... endpoints.
// - Empty/zero/non-numeric :studentId -> 400 Bad Request
// - Mentor accessing unmapped or another mentor's student -> 403 Forbidden
// - Admin accessing missing student -> 404 Not Found
// - Student accessing another student's ID -> 403 Forbidden
func RequireStudentAccess(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		studentID, err := utils.ParsePositiveID(c.Param("studentId"), "studentId")
		if err != nil {
			utils.JSONError(c, http.StatusBadRequest, err.Error())
			c.Abort()
			return
		}

		callerID, ok := GetAuthUserID(c)
		callerRole := GetAuthUserRole(c)
		if !ok || callerID == 0 || callerRole == "" {
			utils.JSONError(c, http.StatusUnauthorized, "Authentication required")
			c.Abort()
			return
		}

		switch callerRole {
		case "mentor":
			owns, err := AssertMentorOwnsStudent(db, callerID, studentID)
			if err != nil {
				utils.JSONError(c, http.StatusInternalServerError, "Failed to verify student ownership")
				c.Abort()
				return
			}
			if !owns {
				utils.JSONError(c, http.StatusForbidden, "Access denied: this student is not assigned to you")
				c.Abort()
				return
			}
		case "admin":
			exists, err := StudentExists(db, studentID)
			if err != nil {
				utils.JSONError(c, http.StatusInternalServerError, "Failed to verify student record")
				c.Abort()
				return
			}
			if !exists {
				utils.JSONError(c, http.StatusNotFound, "Student not found")
				c.Abort()
				return
			}
		case "student":
			if callerID != studentID {
				utils.JSONError(c, http.StatusForbidden, "Access denied: you can only view your own record")
				c.Abort()
				return
			}
		default:
			utils.JSONError(c, http.StatusForbidden, "Access denied")
			c.Abort()
			return
		}

		c.Set(ContextStudentIDKey, studentID)
		c.Next()
	}
}

// GetValidatedStudentID reads the studentId validated by RequireStudentAccess.
func GetValidatedStudentID(c *gin.Context) (uint64, bool) {
	val, exists := c.Get(ContextStudentIDKey)
	if !exists {
		return 0, false
	}
	id, ok := val.(uint64)
	return id, ok
}

