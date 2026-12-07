package middleware

import (
	"net/http"
	"os"
	"strings"

	"github.com/gin-gonic/gin"
)

func isAllowedOrigin(origin string, configured string) bool {
	if origin == "" {
		return false
	}
	for _, item := range strings.Split(configured, ",") {
		if strings.TrimSpace(item) == origin {
			return true
		}
	}
	// Allow standard local React dev origins (localhost, 127.0.0.1, or LAN IP on port 3000).
	if strings.HasPrefix(origin, "http://localhost:") ||
		strings.HasPrefix(origin, "http://127.0.0.1:") ||
		strings.HasSuffix(origin, ":3000") {
		return true
	}
	return false
}

// CORSMiddleware allows the React frontend to communicate with the Go API.
func CORSMiddleware() gin.HandlerFunc {
	configuredOrigins := os.Getenv("CORS_ORIGIN")
	if configuredOrigins == "" {
		configuredOrigins = "http://localhost:3000"
	}

	return func(c *gin.Context) {
		reqOrigin := c.GetHeader("Origin")
		if isAllowedOrigin(reqOrigin, configuredOrigins) {
			c.Writer.Header().Set("Access-Control-Allow-Origin", reqOrigin)
			c.Writer.Header().Set("Vary", "Origin")
		} else {
			c.Writer.Header().Set("Access-Control-Allow-Origin", "http://localhost:3000")
		}

		c.Writer.Header().Set("Access-Control-Allow-Credentials", "true")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, Accept")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		if c.GetHeader("Access-Control-Request-Private-Network") == "true" {
			c.Writer.Header().Set("Access-Control-Allow-Private-Network", "true")
		}

		// Browsers send a preflight OPTIONS request before authenticated/JSON requests.
		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}

		c.Next()
	}
}
