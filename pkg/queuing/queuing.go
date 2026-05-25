package queuing

import (
	"math"

	"github.com/xxx/nurse-handoff-queue/pkg/models"
)

// ProcessDeptData calculates queueing metrics for a department's handover data
func ProcessDeptData(input models.DeptInput) models.DeptMetrics {
	// Calculate arrival rate (lambda) - events per hour
	lambda := calculateArrivalRate(input.Events, input.C)

	// Calculate service rate (mu) - handovers per hour per nurse
	mu := calculateServiceRate(input.Events, input.C)

	// Calculate utilization factor (rho)
	rho := calculateUtilization(lambda, mu, input.C)

	// Calculate P0 (probability of zero customers in system)
	P0 := calculateP0(lambda, mu, input.C)

	// Calculate average queue length (Lq)
	Lq := calculateLq(lambda, mu, input.C, P0)

	// Calculate average waiting time in minutes (Wq)
	WqMinutes := calculateWq(Lq, lambda) * 60

	metrics := models.DeptMetrics{
		DeptID:      input.DeptID,
		DeptName:    input.DeptName,
		Lambda:      lambda,
		Mu:          mu,
		C:           input.C,
		Rho:         rho,
		Lq:          Lq,
		WqMinutes:   WqMinutes,
		P0:          P0,
	}

	return metrics
}

// calculateArrivalRate computes lambda from event timestamps
// Lambda = number of arrivals / time window in hours
func calculateArrivalRate(events []models.HandoffEvent, c int) float64 {
	if len(events) < 2 {
		return 0
	}

	// Sort events by arrival time
	sorted := make([]models.HandoffEvent, len(events))
	copy(sorted, events)

	// Calculate time window (first arrival to last arrival)
	start := sorted[0].ArrivalTime
	end := sorted[len(sorted)-1].ArrivalTime
	hours := end.Sub(start).Hours()

	if hours <= 0 {
		return 0
	}

	// Lambda = arrivals per hour, adjusted by number of nurses
	return float64(len(sorted)) / hours
}

// calculateServiceRate computes mu - average service rate per nurse
// Mu = total handover time / (number of events * average service time)
func calculateServiceRate(events []models.HandoffEvent, c int) float64 {
	if len(events) == 0 {
		return 0
	}

	var totalServiceTime float64 = 0
	for _, e := range events {
		serviceDuration := e.EndTime.Sub(e.StartTime).Minutes()
		totalServiceTime += serviceDuration
	}

	avgServiceMinutes := totalServiceTime / float64(len(events))
	if avgServiceMinutes <= 0 {
		return 0
	}

	// Convert to per hour rate
	return 60.0 / avgServiceMinutes
}

// calculateUtilization calculates rho = lambda / (c * mu)
func calculateUtilization(lambda, mu float64, c int) float64 {
	if mu <= 0 || c <= 0 {
		return 0
	}
	rho := lambda / (float64(c) * mu)
	return math.Min(rho, 1.0) // Cap at 1.0 for display
}

// calculateP0 computes probability of zero customers in system using Erlang-C formula
// P0 = [sum_{n=0}^{c-1} (lambda/mu)^n / n! + (lambda/mu)^c / (c! * (1 - rho))]^-1
func calculateP0(lambda, mu float64, c int) float64 {
	rho := lambda / (float64(c) * mu)

	// If system is overloaded, return small probability
	if rho >= 1.0 {
		return 0.0
	}

	r := lambda / mu // traffic intensity

	// Calculate sum_{n=0}^{c-1} (r^n / n!)
	sum := 0.0
	for n := 0; n < c; n++ {
		sum += math.Pow(r, float64(n)) / factorial(n)
	}

	// Add the second term: r^c / (c! * (1 - rho))
	secondTerm := math.Pow(r, float64(c)) / (factorial(c) * (1 - rho))

	P0 := 1.0 / (sum + secondTerm)
	return P0
}

// calculateLq computes average queue length using Erlang-C formula
// Lq = (P0 * (lambda/mu)^c * rho) / (c! * (1 - rho)^2)
func calculateLq(lambda, mu float64, c int, P0 float64) float64 {
	rho := lambda / (float64(c) * mu)

	if rho >= 1.0 {
		return 0.0 // System overloaded
	}

	r := lambda / mu

	// Lq = P0 * r^c * rho / (c! * (1 - rho)^2)
	numerator := P0 * math.Pow(r, float64(c)) * rho
	denominator := factorial(c) * math.Pow(1-rho, 2)

	if denominator == 0 {
		return 0.0
	}

	return numerator / denominator
}

// calculateWq computes average waiting time in hours
// Wq = Lq / lambda
func calculateWq(Lq, lambda float64) float64 {
	if lambda <= 0 {
		return 0.0
	}
	return Lq / lambda
}

// factorial computes n!
func factorial(n int) float64 {
	if n <= 1 {
		return 1.0
	}
	result := 1.0
	for i := 2; i <= n; i++ {
		result *= float64(i)
	}
	return result
}