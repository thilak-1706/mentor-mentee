package utils

import (
	"os"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

func TestGenerateAndValidateToken(t *testing.T) {
	os.Setenv("JWT_SECRET", "test_secret_key_for_unit_tests")
	os.Setenv("JWT_EXPIRY_HOURS", "1")

	token, err := GenerateToken(2, "ananya.mentor@iecc.edu", "mentor", "Dr. Ananya Sharma")
	if err != nil {
		t.Fatalf("expected token generation to succeed, got error: %v", err)
	}
	if token == "" {
		t.Fatal("expected non-empty JWT token")
	}

	claims, err := ValidateToken(token)
	if err != nil {
		t.Fatalf("expected token validation to succeed, got error: %v", err)
	}
	if claims.UserID != 2 || claims.Role != "mentor" || claims.Email != "ananya.mentor@iecc.edu" {
		t.Fatalf("unexpected claims: %+v", claims)
	}

	// Tampered token must be rejected.
	if _, err := ValidateToken(token + "tampered"); err == nil {
		t.Fatal("expected tampered token to fail validation")
	}
}

func TestExpiredToken(t *testing.T) {
	os.Setenv("JWT_SECRET", "test_secret_key_for_unit_tests")

	// Create a token that expired one hour ago.
	claims := JWTClaims{
		UserID: 2,
		Email:  "ananya.mentor@iecc.edu",
		Role:   "mentor",
		Name:   "Dr. Ananya Sharma",
		RegisteredClaims: jwt.RegisteredClaims{
			Subject:   "2",
			IssuedAt:  jwt.NewNumericDate(time.Now().Add(-2 * time.Hour)),
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(-1 * time.Hour)),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)

	secret, err := getJWTSecret()
	if err != nil {
		t.Fatalf("failed to get JWT secret: %v", err)
	}

	tokenString, err := token.SignedString(secret)
	if err != nil {
		t.Fatalf("failed to create expired token: %v", err)
	}

	// Expired token must be rejected.
	_, err = ValidateToken(tokenString)
	if err == nil {
		t.Fatal("expected expired token to be rejected")
	}

	t.Log("Expired token correctly rejected")
}
