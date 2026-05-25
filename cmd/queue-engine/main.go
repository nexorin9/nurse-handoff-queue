package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"log"
	"net/http"
	"os"

	"github.com/xxx/nurse-handoff-queue/pkg/models"
	"github.com/xxx/nurse-handoff-queue/pkg/queuing"
)

var (
	inputFile string
	outputFile string
	format string
	dryRun bool
	serverMode bool
	serverPort string
)

func init() {
	flag.StringVar(&inputFile, "input", "", "Input JSON file path")
	flag.StringVar(&outputFile, "output", "", "Output file path (default: stdout)")
	flag.StringVar(&format, "format", "text", "Output format: text, json")
	flag.BoolVar(&dryRun, "dry-run", false, "Dry run mode (no external services)")
	flag.BoolVar(&serverMode, "server", false, "Run as HTTP server")
	flag.StringVar(&serverPort, "port", "8080", "Server port")
}

func main() {
	flag.Parse()

	if serverMode {
		startServer(serverPort)
		return
	}

	if inputFile == "" {
		flag.Usage()
		os.Exit(1)
	}

	// Read input file
	data, err := os.ReadFile(inputFile)
	if err != nil {
		log.Fatalf("Failed to read input file: %v", err)
	}

	var inputs []models.DeptInput
	if err := json.Unmarshal(data, &inputs); err != nil {
		log.Fatalf("Failed to parse input JSON: %v", err)
	}

	// Process each department
	var results []models.DeptMetrics
	for _, input := range inputs {
		metrics := queuing.ProcessDeptData(input)
		results = append(results, metrics)
	}

	// Output results
	var output []byte
	if format == "json" {
		output, err = json.MarshalIndent(results, "", "  ")
		if err != nil {
			log.Fatalf("Failed to marshal JSON: %v", err)
		}
	} else {
		// Text format
		for _, m := range results {
			fmt.Printf("Dept: %s | Lq: %.2f | Wq: %.2f min | ρ: %.2f | Po: %.4f\n",
				m.DeptID, m.Lq, m.WqMinutes, m.Rho, m.P0)
		}
		return
	}

	if outputFile != "" {
		if err := os.WriteFile(outputFile, output, 0644); err != nil {
			log.Fatalf("Failed to write output file: %v", err)
		}
	} else {
		fmt.Println(string(output))
	}
}

// startServer starts the HTTP API server
func startServer(port string) {
	// Health check endpoint (liveness probe)
	http.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]string{"status": "ok"})
	})

	// Readiness probe endpoint
	http.HandleFunc("/ready", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]string{"status": "ready"})
	})

	http.HandleFunc("/api/v1/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]string{"status": "ok"})
	})

	// Calculate endpoint
	http.HandleFunc("/api/v1/calculate", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
			return
		}
		defer r.Body.Close()

		var input models.DeptInput
		if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}

		metrics := queuing.ProcessDeptData(input)
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(metrics)
	})

	log.Printf("Queue engine server starting on port %s", port)
	if err := http.ListenAndServe(":"+port, nil); err != nil {
		log.Fatalf("Server failed: %v", err)
	}
}