package main

import (
	"log"
	"os"

	"mentor-mentee-backend/config"
	"mentor-mentee-backend/routes"

	"github.com/joho/godotenv"
)

func main() {
	// Step 1: Load environment variables from .env
	if err := godotenv.Overload(); err != nil {
		log.Println("Warning: .env file not loaded:", err)
	} else {
		log.Println(".env file loaded successfully.")
	}

	// Step 2: Debug database configuration
	log.Println("Checking database configuration...")
	log.Println("DB_USER:", os.Getenv("DB_USER"))
	log.Println("DB_HOST:", os.Getenv("DB_HOST"))
	log.Println("DB_PORT:", os.Getenv("DB_PORT"))
	log.Println("DB_NAME:", os.Getenv("DB_NAME"))
	log.Println("DB_PASSWORD loaded:", os.Getenv("DB_PASSWORD") != "")

	// Step 3: Connect to MySQL
	db, err := config.InitDB()
	if err != nil {
		log.Fatalf("Startup error: %v", err)
	}
	defer db.Close()

	log.Println("Connected to MySQL database successfully!")

	// Step 4: Initialize Gin routes
	router := routes.SetupRouter(db)

	// Step 5: Get server port
	port := os.Getenv("SERVER_PORT")
	if port == "" {
		port = "8080"
	}

	// Step 6: Start Gin server
	log.Printf("Starting Gin server on http://localhost:%s", port)

	if err := router.Run(":" + port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
