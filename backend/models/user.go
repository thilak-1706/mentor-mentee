package models

import "time"

// User represents a row in the `users` table (admin, mentor, or student).
type User struct {
	ID           uint64    `json:"id"`
	Name         string    `json:"name"`
	Email        string    `json:"email"`
	PasswordHash string    `json:"-"` // Never serialize password hashes into JSON responses
	Role         string    `json:"role"`
	Dept         string    `json:"dept"`
	RegisterNo   *string   `json:"register_no,omitempty"`
	Phone        *string   `json:"phone,omitempty"`
	Status       int       `json:"status"`
	CreatedAt    time.Time `json:"created_at,omitempty"`
	UpdatedAt    time.Time `json:"updated_at,omitempty"`
}

// LoginRequest validates incoming JSON for POST /auth/login.
type LoginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

// GoogleLoginRequest validates incoming Google Identity Services ID token for POST /auth/google.
type GoogleLoginRequest struct {
	Credential string `json:"credential" binding:"required"`
}

// LoginResponse is returned when login succeeds.
type LoginResponse struct {
	Token string `json:"token"`
	User  User   `json:"user"`
}

