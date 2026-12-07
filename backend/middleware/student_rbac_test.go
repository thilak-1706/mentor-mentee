package middleware

import (
	"net/http"
	"net/http/httptest"
	"os"
	"testing"

	"mentor-mentee-backend/utils"

	"github.com/gin-gonic/gin"
)

func TestStudentRoleIsolation(t *testing.T) {
	gin.SetMode(gin.TestMode)
	os.Setenv("JWT_SECRET", "test_student_rbac_secret")

	router := gin.New()
	router.GET("/student/dashboard", AuthMiddleware(), RequireRoles("student"), func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"ok": true})
	})
	router.GET("/mentor/mentees", AuthMiddleware(), RequireRoles("mentor", "admin"), func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"ok": true})
	})
	router.GET("/admin/mentor-mentee", AuthMiddleware(), RequireRoles("admin"), func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"ok": true})
	})

	studentToken, _ := utils.GenerateToken(4, "aarav.student@iecc.edu", "student", "Aarav Patel")
	mentorToken, _ := utils.GenerateToken(2, "ananya.mentor@iecc.edu", "mentor", "Dr. Ananya")

	// 1. Unauthenticated -> 401
	req := httptest.NewRequest(http.MethodGet, "/student/dashboard", nil)
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 without token, got %d", w.Code)
	}

	// 2. Student accessing /student/dashboard -> 200
	req = httptest.NewRequest(http.MethodGet, "/student/dashboard", nil)
	req.Header.Set("Authorization", "Bearer "+studentToken)
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for student on /student/dashboard, got %d", w.Code)
	}

	// 3. Student accessing /mentor/mentees -> 403
	req = httptest.NewRequest(http.MethodGet, "/mentor/mentees", nil)
	req.Header.Set("Authorization", "Bearer "+studentToken)
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for student on /mentor/mentees, got %d", w.Code)
	}

	// 4. Student accessing /admin/mentor-mentee -> 403
	req = httptest.NewRequest(http.MethodGet, "/admin/mentor-mentee", nil)
	req.Header.Set("Authorization", "Bearer "+studentToken)
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for student on /admin/mentor-mentee, got %d", w.Code)
	}

	// 5. Mentor accessing /student/dashboard -> 403
	req = httptest.NewRequest(http.MethodGet, "/student/dashboard", nil)
	req.Header.Set("Authorization", "Bearer "+mentorToken)
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for mentor on /student/dashboard, got %d", w.Code)
	}
}

