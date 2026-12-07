package controllers

import (
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"

	"mentor-mentee-backend/middleware"
	"mentor-mentee-backend/models"
	"mentor-mentee-backend/utils"

	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
)

// AuthController handles authentication endpoints.
type AuthController struct {
	DB *sql.DB
}

// NewAuthController creates an AuthController backed by the MySQL pool.
func NewAuthController(db *sql.DB) *AuthController {
	return &AuthController{DB: db}
}

type googleTokenInfo struct {
	Aud           string `json:"aud"`
	Email         string `json:"email"`
	EmailVerified string `json:"email_verified"`
	Iss           string `json:"iss"`
	Name          string `json:"name"`
}

// Login authenticates a user by email and password, returning a signed JWT token.
// POST /auth/login
func (ac *AuthController) Login(c *gin.Context) {
	var req models.LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "Valid email and password are required")
		return
	}

	email := strings.TrimSpace(strings.ToLower(req.Email))

	var user models.User
	query := `
		SELECT id, name, email, password_hash, role, dept, register_no, phone, status, created_at, updated_at
		FROM users
		WHERE LOWER(email) = ? AND status = 1
		LIMIT 1
	`
	err := ac.DB.QueryRow(query, email).Scan(
		&user.ID,
		&user.Name,
		&user.Email,
		&user.PasswordHash,
		&user.Role,
		&user.Dept,
		&user.RegisterNo,
		&user.Phone,
		&user.Status,
		&user.CreatedAt,
		&user.UpdatedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			utils.JSONError(c, http.StatusUnauthorized, "Invalid email or password")
			return
		}
		utils.JSONError(c, http.StatusInternalServerError, "Failed to verify login credentials")
		return
	}

	// Compare plain-text password against stored bcrypt hash.
	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.Password)); err != nil {
		utils.JSONError(c, http.StatusUnauthorized, "Invalid email or password")
		return
	}

	token, err := utils.GenerateToken(user.ID, user.Email, user.Role, user.Name)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to generate authentication token")
		return
	}

	utils.JSONSuccess(c, http.StatusOK, "Login successful", models.LoginResponse{
		Token: token,
		User:  user,
	})
}

// GoogleLogin verifies a Google Identity Services ID token with Google's tokeninfo endpoint,
// matches the verified email against active registered users, and returns a signed app JWT.
// POST /auth/google
func (ac *AuthController) GoogleLogin(c *gin.Context) {
	expectedClientID := strings.TrimSpace(os.Getenv("GOOGLE_CLIENT_ID"))
	if expectedClientID == "" {
		utils.JSONError(c, http.StatusServiceUnavailable, "Google Sign-In is not configured on the server (set GOOGLE_CLIENT_ID in backend/.env)")
		return
	}

	var req models.GoogleLoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "Google credential token is required")
		return
	}

	httpClient := &http.Client{Timeout: 8 * time.Second}
	verifyURL := "https://oauth2.googleapis.com/tokeninfo?id_token=" + url.QueryEscape(req.Credential)
	resp, err := httpClient.Get(verifyURL)
	if err != nil || resp.StatusCode != http.StatusOK {
		if resp != nil {
			_ = resp.Body.Close()
		}
		utils.JSONError(c, http.StatusUnauthorized, "Invalid or expired Google credential")
		return
	}
	defer resp.Body.Close()

	var info googleTokenInfo
	if err := json.NewDecoder(resp.Body).Decode(&info); err != nil {
		utils.JSONError(c, http.StatusUnauthorized, "Unable to parse Google token verification response")
		return
	}

	if info.Aud != expectedClientID {
		utils.JSONError(c, http.StatusUnauthorized, "Google token audience mismatch")
		return
	}
	if info.EmailVerified != "true" || strings.TrimSpace(info.Email) == "" {
		utils.JSONError(c, http.StatusUnauthorized, "Google account email is not verified")
		return
	}

	email := strings.TrimSpace(strings.ToLower(info.Email))

	var user models.User
	query := `
		SELECT id, name, email, password_hash, role, dept, register_no, phone, status, created_at, updated_at
		FROM users
		WHERE LOWER(email) = ? AND status = 1
		LIMIT 1
	`
	err = ac.DB.QueryRow(query, email).Scan(
		&user.ID,
		&user.Name,
		&user.Email,
		&user.PasswordHash,
		&user.Role,
		&user.Dept,
		&user.RegisterNo,
		&user.Phone,
		&user.Status,
		&user.CreatedAt,
		&user.UpdatedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			utils.JSONError(c, http.StatusForbidden, "No active Mentor/Admin account is registered for "+email)
			return
		}
		utils.JSONError(c, http.StatusInternalServerError, "Failed to verify user account")
		return
	}

	token, err := utils.GenerateToken(user.ID, user.Email, user.Role, user.Name)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to generate authentication token")
		return
	}

	utils.JSONSuccess(c, http.StatusOK, "Google login successful", models.LoginResponse{
		Token: token,
		User:  user,
	})
}

// Me returns the currently authenticated user's basic profile from the database.
// GET /auth/me
func (ac *AuthController) Me(c *gin.Context) {
	userID, ok := middleware.GetAuthUserID(c)
	if !ok || userID == 0 {
		utils.JSONError(c, http.StatusUnauthorized, "Authentication required")
		return
	}

	var user models.User
	query := `
		SELECT id, name, email, role, dept, register_no, phone, status, created_at, updated_at
		FROM users
		WHERE id = ? AND status = 1
		LIMIT 1
	`
	err := ac.DB.QueryRow(query, userID).Scan(
		&user.ID,
		&user.Name,
		&user.Email,
		&user.Role,
		&user.Dept,
		&user.RegisterNo,
		&user.Phone,
		&user.Status,
		&user.CreatedAt,
		&user.UpdatedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			utils.JSONError(c, http.StatusNotFound, "User not found")
			return
		}
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load current user")
		return
	}

	utils.JSONSuccess(c, http.StatusOK, "Authenticated user fetched", user)
}
