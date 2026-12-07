package utils

import (
	"database/sql"
	"fmt"
	"strconv"
	"strings"
	"time"
)

// ParsePositiveID validates that a URL or path ID is non-empty, numeric, and > 0.
// Returns an error suitable for a 400 Bad Request response if invalid.
func ParsePositiveID(raw string, fieldName string) (uint64, error) {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return 0, fmt.Errorf("%s is required", fieldName)
	}

	id, err := strconv.ParseUint(trimmed, 10, 64)
	if err != nil || id == 0 {
		return 0, fmt.Errorf("%s must be a positive integer", fieldName)
	}

	return id, nil
}

// IsValidEnum checks whether value matches one of the allowed enum strings.
func IsValidEnum(value string, allowed ...string) bool {
	for _, option := range allowed {
		if value == option {
			return true
		}
	}
	return false
}

// ParseDateString validates YYYY-MM-DD format and returns a sql.NullString for MySQL DATE columns.
func ParseDateString(raw string, fieldName string, required bool) (sql.NullString, error) {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		if required {
			return sql.NullString{}, fmt.Errorf("%s is required (YYYY-MM-DD)", fieldName)
		}
		return sql.NullString{Valid: false}, nil
	}

	if _, err := time.Parse("2006-01-02", trimmed); err != nil {
		return sql.NullString{}, fmt.Errorf("%s must be in YYYY-MM-DD format", fieldName)
	}

	return sql.NullString{String: trimmed, Valid: true}, nil
}
