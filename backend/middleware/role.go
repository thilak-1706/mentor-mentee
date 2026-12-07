package middleware

import (
	"net/http"

	"mentor-mentee-backend/utils"

	"github.com/gin-gonic/gin"
)

// RequireRoles ensures the authenticated user holds one of the allowed roles.
// Note: Role checks only grant path access; student endpoints must still check ownership.
func RequireRoles(allowedRoles ...string) gin.HandlerFunc {
	allowedSet := make(map[string]bool, len(allowedRoles))
	for _, role := range allowedRoles {
		allowedSet[role] = true
	}

	return func(c *gin.Context) {
		role := GetAuthUserRole(c)
		if role == "" {
			utils.JSONError(c, http.StatusUnauthorized, "Authentication required")
			c.Abort()
			return
		}

		if !allowedSet[role] {
			utils.JSONError(c, http.StatusForbidden, "Access denied: insufficient permissions for this resource")
			c.Abort()
			return
		}

		c.Next()
	}
}

