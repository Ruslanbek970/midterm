package main

import (
	"context"
	"database/sql"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gorilla/mux"
	_ "github.com/lib/pq"
	"github.com/joho/godotenv"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func getenvFallback(keys ...string) string {
	for _, k := range keys {
		if v := os.Getenv(k); v != "" {
			return v
		}
	}
	return ""
}

func main() {
	_ = godotenv.Load()

	host := getenvFallback("PG_HOST", "DB_HOST", "HOST")
	port := getenvFallback("PG_PORT", "DB_PORT", "PORT")
	user := getenvFallback("PG_USER", "DB_USER", "USER")
	pass := getenvFallback("PG_PASS", "DB_PASSWORD", "PG_PASS")
	dbname := getenvFallback("PG_DB", "DB_NAME", "PG_DB")
	portHttp := getenvFallback("PORT", "SERVER_PORT", "HTTP_PORT")
	if portHttp == "" {
		portHttp = "8000"
	}
	sslmode := getenvFallback("DB_SSLMODE", "PG_SSLMODE", "disable")
	if sslmode == "" {
		sslmode = "disable"
	}

	if host == "" || port == "" || user == "" || dbname == "" {
		log.Fatalf("Missing DB connection env variables. Check .env (PG_HOST/PG_PORT/PG_USER/PG_PASS/PG_DB).")
	}

	dsn := fmt.Sprintf("host=%s port=%s user=%s password=%s dbname=%s sslmode=%s", host, port, user, pass, dbname, sslmode)
	log.Printf("Connecting to DB: host=%s port=%s db=%s user=%s", host, port, dbname, user)

	sqlDB, err := sql.Open("postgres", dsn)
	if err != nil {
		log.Fatal("sql open:", err)
	}
	// Проверим соединение
	if err := sqlDB.Ping(); err != nil {
		log.Fatal("sql ping:", err)
	}
	log.Println("database/sql: connected OK")

	gormDB, err := gorm.Open(postgres.Open(dsn), &gorm.Config{})
	if err != nil {
		_ = sqlDB.Close()
		log.Fatal("gorm open:", err)
	}
	log.Println("GORM: connected OK")

	// AutoMigrate модели
	if err := gormDB.AutoMigrate(&Task{}); err != nil {
		_ = sqlDB.Close()
		log.Fatal("auto migrate:", err)
	}
	log.Println("AutoMigrate completed")

	app := &App{GormDB: gormDB, SQLDB: sqlDB}

	r := mux.NewRouter()

	// CORS middleware
	r.Use(func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, req *http.Request) {
			w.Header().Set("Access-Control-Allow-Origin", "*")
			w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With")
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
			if req.Method == http.MethodOptions {
				w.WriteHeader(http.StatusOK)
				return
			}
			next.ServeHTTP(w, req)
		})
	})

	// OPTIONS fallback for /api/*
	r.PathPrefix("/api/").Methods(http.MethodOptions).HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
	})

	api := r.PathPrefix("/api").Subrouter()
	api.HandleFunc("/tasks", app.CreateTask).Methods("POST")
	api.HandleFunc("/tasks", app.ListTasks).Methods("GET")
	api.HandleFunc("/tasks/{id}", app.GetTask).Methods("GET")     // <-- GET by id
	api.HandleFunc("/tasks/{id}", app.UpdateTask).Methods("PUT")
	api.HandleFunc("/tasks/{id}", app.DeleteTask).Methods("DELETE")

	srv := &http.Server{
		Addr:    ":" + portHttp,
		Handler: r,
	}

	// Запуск сервера
	go func() {
		log.Printf("Server running on :%s", portHttp)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("ListenAndServe(): %v", err)
		}
	}()

	// Graceful shutdown
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit
	log.Println("Shutting down server...")

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	if err := srv.Shutdown(ctx); err != nil {
		log.Fatalf("Server Shutdown Failed:%+v", err)
	}

	// Закрываем sqlDB
	if err := sqlDB.Close(); err != nil {
		log.Printf("sqlDB close error: %v", err)
	} else {
		log.Println("sqlDB closed")
	}

	log.Println("Server exited properly")
}
