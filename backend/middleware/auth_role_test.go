package middleware

import (
	"net/http"
	"net/http/httptest"
	"os"
	"testing"

	"mentor-mentee-backend/utils"

	"github.com/gin-gonic/gin"
)

func TestAuthAndRoleMiddleware(t *testing.T) {
	gin.SetMode(gin.TestMode)
	os.Setenv("JWT_SECRET", "test_middleware_secret")

	router := gin.New()
	router.GET("/admin-only", AuthMiddleware(), RequireRoles("admin"), func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"ok": true})
	})

	// 1. Missing token -> 401
	req := httptest.NewRequest(http.MethodGet, "/admin-only", nil)
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 without token, got %d", w.Code)
	}

	// 2. Mentor token on admin-only route -> 403
	mentorToken, _ := utils.GenerateToken(2, "ananya.mentor@iecc.edu", "mentor", "Dr. Ananya")
	req = httptest.NewRequest(http.MethodGet, "/admin-only", nil)
	req.Header.Set("Authorization", "Bearer "+mentorToken)
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for mentor on admin route, got %d", w.Code)
	}

	// 3. Admin token on admin-only route -> 200
	adminToken, _ := utils.GenerateToken(1, "admin@iecc.edu", "admin", "Admin")
	req = httptest.NewRequest(http.MethodGet, "/admin-only", nil)
	req.Header.Set("Authorization", "Bearer "+adminToken)
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 for admin on admin route, got %d", w.Code)
	}
}

func TestRequireStudentAccessRejectsInvalidIDs(t *testing.T) {
	gin.SetMode(gin.TestMode)
	os.Setenv("JWT_SECRET", "test_middleware_secret")

	router := gin.New()
	router.GET("/mentor/mentees/:studentId", AuthMiddleware(), RequireStudentAccess(nil), func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"ok": true})
	})

	mentorToken, _ := utils.GenerateToken(2, "ananya.mentor@iecc.edu", "mentor", "Dr. Ananya")

	for _, badID := range []string{"0", "abc", "-1"} {
		req := httptest.NewRequest(http.MethodGet, "/mentor/mentees/"+badID, nil)
		req.Header.Set("Authorization", "Bearer "+mentorToken)
		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)
		if w.Code != http.StatusBadRequest {
			t.Fatalf("expected 400 for studentId=%q, got %d", badID, w.Code)
		}
	}
}

