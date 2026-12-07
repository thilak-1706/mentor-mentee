package config

import (
	"database/sql"
	"fmt"
	"os"
	"time"

	mysql "github.com/go-sql-driver/mysql"
)

var DB *sql.DB

func InitDB() (*sql.DB, error) {
	host := getEnv("DB_HOST", "127.0.0.1")
	port := getEnv("DB_PORT", "3306")
	user := getEnv("DB_USER", "mentor_app")
	password := os.Getenv("DB_PASSWORD")
	dbName := getEnv("DB_NAME", "mentor_mentee")

	if password == "" {
		return nil, fmt.Errorf("DB_PASSWORD is missing from .env")
	}

	// Build the MySQL connection configuration safely.
	cfg := mysql.Config{
		User:      user,
		Passwd:    password,
		Net:       "tcp",
		Addr:      host + ":" + port,
		DBName:    dbName,
		ParseTime: true,
		Loc:       time.Local,
		Params: map[string]string{
			"charset": "utf8mb4",
		},
	}

	db, err := sql.Open("mysql", cfg.FormatDSN())
	if err != nil {
		return nil, fmt.Errorf("failed to prepare MySQL connection: %w", err)
	}

	db.SetMaxOpenConns(25)
	db.SetMaxIdleConns(10)
	db.SetConnMaxLifetime(5 * time.Minute)

	if err := db.Ping(); err != nil {
		_ = db.Close()
		return nil, fmt.Errorf(
			"failed to connect to MySQL at %s:%s/%s: %w",
			host, port, dbName, err,
		)
	}

	DB = db
	return db, nil
}

func getEnv(key, fallback string) string {
	val := os.Getenv(key)
	if val == "" {
		return fallback
	}
	return val
}
