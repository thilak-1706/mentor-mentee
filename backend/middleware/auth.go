package middleware

import (
	"net/http"
	"strings"

	"mentor-mentee-backend/utils"

	"github.com/gin-gonic/gin"
)

const (
	ContextUserIDKey    = "userID"
	ContextUserRoleKey  = "userRole"
	ContextUserEmailKey = "userEmail"
	ContextUserNameKey  = "userName"
)

// AuthMiddleware validates the Bearer JWT token and attaches user identity to Gin context.
func AuthMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			utils.JSONError(c, http.StatusUnauthorized, "Authorization header is required")
			c.Abort()
			return
		}

		parts := strings.SplitN(authHeader, " ", 2)
		if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") || strings.TrimSpace(parts[1]) == "" {
			utils.JSONError(c, http.StatusUnauthorized, "Authorization header must be in the format: Bearer <token>")
			c.Abort()
			return
		}

		claims, err := utils.ValidateToken(strings.TrimSpace(parts[1]))
		if err != nil {
			utils.JSONError(c, http.StatusUnauthorized, "Invalid or expired token")
			c.Abort()
			return
		}

		// Store verified identity from JWT; controllers must only read identity from here.
		c.Set(ContextUserIDKey, claims.UserID)
		c.Set(ContextUserRoleKey, claims.Role)
		c.Set(ContextUserEmailKey, claims.Email)
		c.Set(ContextUserNameKey, claims.Name)

		c.Next()
	}
}

// GetAuthUserID extracts the authenticated user's ID from Gin context.
func GetAuthUserID(c *gin.Context) (uint64, bool) {
	val, exists := c.Get(ContextUserIDKey)
	if !exists {
		return 0, false
	}
	id, ok := val.(uint64)
	return id, ok
}

// GetAuthUserRole extracts the authenticated user's role from Gin context.
func GetAuthUserRole(c *gin.Context) string {
	val, exists := c.Get(ContextUserRoleKey)
	if !exists {
		return ""
	}
	role, _ := val.(string)
	return role
}

