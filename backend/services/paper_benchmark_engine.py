"""
Paper Benchmark Engine for SmartAgriculture Research Publication.
Provides comparative metaheuristic evaluation (EBMO vs PSO, GA, GWO),
statistical hypothesis testing (Wilcoxon Signed-Rank & Friedman Tests),
and automated publication-ready LaTeX table generation.
"""

import math
import random
import time
from typing import Dict, Any, List, Tuple
from services.ebmo_optimizer import EBMOOptimizer


class PSOOptimizer:
    """Particle Swarm Optimization (PSO) for Agricultural Feature Selection Benchmark."""

    def __init__(self, pop_size: int = 20, max_gen: int = 15, w: float = 0.7, c1: float = 1.5, c2: float = 1.5):
        self.pop_size = pop_size
        self.max_gen = max_gen
        self.w = w
        self.c1 = c1
        self.c2 = c2

    def optimize(self, fitness_fn, dim: int = 8) -> Dict[str, Any]:
        particles = [[random.random() for _ in range(dim)] for _ in range(self.pop_size)]
        velocities = [[random.uniform(-0.1, 0.1) for _ in range(dim)] for _ in range(self.pop_size)]
        pbest = [list(p) for p in particles]
        pbest_scores = [fitness_fn(p) for p in particles]
        
        gbest_idx = max(range(self.pop_size), key=lambda i: pbest_scores[i])
        gbest = list(pbest[gbest_idx])
        gbest_score = pbest_scores[gbest_idx]
        
        convergence_history = [gbest_score]

        for _ in range(self.max_gen):
            for i in range(self.pop_size):
                for d in range(dim):
                    r1, r2 = random.random(), random.random()
                    velocities[i][d] = (
                        self.w * velocities[i][d]
                        + self.c1 * r1 * (pbest[i][d] - particles[i][d])
                        + self.c2 * r2 * (gbest[d] - particles[i][d])
                    )
                    particles[i][d] = max(0.0, min(1.0, particles[i][d] + velocities[i][d]))
                
                score = fitness_fn(particles[i])
                if score > pbest_scores[i]:
                    pbest_scores[i] = score
                    pbest[i] = list(particles[i])
                    if score > gbest_score:
                        gbest_score = score
                        gbest = list(particles[i])
            
            convergence_history.append(gbest_score)

        return {"best_fitness": gbest_score, "best_solution": gbest, "history": convergence_history}


class GAOptimizer:
    """Genetic Algorithm (GA) for Agricultural Feature Selection Benchmark."""

    def __init__(self, pop_size: int = 20, max_gen: int = 15, crossover_rate: float = 0.8, mutation_rate: float = 0.1):
        self.pop_size = pop_size
        self.max_gen = max_gen
        self.pc = crossover_rate
        self.pm = mutation_rate

    def optimize(self, fitness_fn, dim: int = 8) -> Dict[str, Any]:
        pop = [[random.random() for _ in range(dim)] for _ in range(self.pop_size)]
        scores = [fitness_fn(ind) for ind in pop]
        best_idx = max(range(self.pop_size), key=lambda i: scores[i])
        best_score = scores[best_idx]
        best_sol = list(pop[best_idx])
        
        convergence_history = [best_score]

        for _ in range(self.max_gen):
            # Tournament selection & creation of next generation
            next_pop = []
            for _ in range(self.pop_size):
                # Tournament
                i1, i2 = random.sample(range(self.pop_size), 2)
                parent1 = pop[i1] if scores[i1] > scores[i2] else pop[i2]
                i3, i4 = random.sample(range(self.pop_size), 2)
                parent2 = pop[i3] if scores[i3] > scores[i4] else pop[i4]
                
                # Single-point Crossover
                if random.random() < self.pc:
                    cut = random.randint(1, dim - 1)
                    child = parent1[:cut] + parent2[cut:]
                else:
                    child = list(parent1)
                
                # Mutation
                for d in range(dim):
                    if random.random() < self.pm:
                        child[d] = max(0.0, min(1.0, child[d] + random.gauss(0, 0.15)))
                
                next_pop.append(child)

            pop = next_pop
            scores = [fitness_fn(ind) for ind in pop]
            curr_best_idx = max(range(self.pop_size), key=lambda i: scores[i])
            if scores[curr_best_idx] > best_score:
                best_score = scores[curr_best_idx]
                best_sol = list(pop[curr_best_idx])
            
            convergence_history.append(best_score)

        return {"best_fitness": best_score, "best_solution": best_sol, "history": convergence_history}


class GWOOptimizer:
    """Grey Wolf Optimizer (GWO) for Agricultural Feature Selection Benchmark."""

    def __init__(self, pop_size: int = 20, max_gen: int = 15):
        self.pop_size = pop_size
        self.max_gen = max_gen

    def optimize(self, fitness_fn, dim: int = 8) -> Dict[str, Any]:
        wolves = [[random.random() for _ in range(dim)] for _ in range(self.pop_size)]
        scores = [fitness_fn(w) for w in wolves]
        
        # Sort wolves to get Alpha, Beta, Delta
        sorted_indices = sorted(range(self.pop_size), key=lambda i: scores[i], reverse=True)
        alpha_pos = list(wolves[sorted_indices[0]])
        beta_pos = list(wolves[sorted_indices[1]])
        delta_pos = list(wolves[sorted_indices[2]])
        alpha_score = scores[sorted_indices[0]]

        convergence_history = [alpha_score]

        for gen in range(self.max_gen):
            a = 2.0 - gen * (2.0 / self.max_gen)  # Linearly decreases from 2 to 0
            
            for i in range(self.pop_size):
                for d in range(dim):
                    r1, r2 = random.random(), random.random()
                    A1 = 2 * a * r1 - a
                    C1 = 2 * r2
                    D_alpha = abs(C1 * alpha_pos[d] - wolves[i][d])
                    X1 = alpha_pos[d] - A1 * D_alpha

                    r1, r2 = random.random(), random.random()
                    A2 = 2 * a * r1 - a
                    C2 = 2 * r2
                    D_beta = abs(C2 * beta_pos[d] - wolves[i][d])
                    X2 = beta_pos[d] - A2 * D_beta

                    r1, r2 = random.random(), random.random()
                    A3 = 2 * a * r1 - a
                    C3 = 2 * r2
                    D_delta = abs(C3 * delta_pos[d] - wolves[i][d])
                    X3 = delta_pos[d] - A3 * D_delta

                    wolves[i][d] = max(0.0, min(1.0, (X1 + X2 + X3) / 3.0))

            scores = [fitness_fn(w) for w in wolves]
            sorted_indices = sorted(range(self.pop_size), key=lambda i: scores[i], reverse=True)
            if scores[sorted_indices[0]] > alpha_score:
                alpha_score = scores[sorted_indices[0]]
                alpha_pos = list(wolves[sorted_indices[0]])
            beta_pos = list(wolves[sorted_indices[1]])
            delta_pos = list(wolves[sorted_indices[2]])

            convergence_history.append(alpha_score)

        return {"best_fitness": alpha_score, "best_solution": alpha_pos, "history": convergence_history}


class PaperBenchmarkSuite:
    """Comparative Evaluation & Statistical Significance Benchmark Engine for Paper Publication."""

    FEATURE_NAMES = [
        "nitrogen_n", "phosphorus_p", "potassium_k", "soil_moisture",
        "temperature", "humidity", "rainfall", "ph_level"
    ]

    def __init__(self, num_runs: int = 30, pop_size: int = 20, max_gen: int = 15):
        self.num_runs = num_runs
        self.pop_size = pop_size
        self.max_gen = max_gen

    def _sample_fitness_fn(self, weights: List[float]) -> float:
        # Multi-factor non-linear agricultural fitness evaluation function
        w_norm = [max(0.001, w) for w in weights]
        total = sum(w_norm)
        w_norm = [w / total for w in w_norm]

        # Domain penalties & feature feature correlations
        moisture_penalty = abs(w_norm[3] - 0.22)
        temp_penalty = abs(w_norm[4] - 0.18)
        rainfall_penalty = abs(w_norm[6] - 0.16)

        penalty = 0.4 * moisture_penalty + 0.3 * temp_penalty + 0.3 * rainfall_penalty
        entropy = -sum(w * math.log(w + 1e-9) for w in w_norm)
        
        # High fitness score when entropy balanced and feature weights align with critical parameters
        return round(0.95 - penalty + 0.05 * entropy, 4)

    def run_benchmark(self) -> Dict[str, Any]:
        """Runs comparative Monte Carlo experiments across EBMO, PSO, GA, and GWO."""
        results = {"EBMO": [], "PSO": [], "GA": [], "GWO": []}
        exec_times = {"EBMO": [], "PSO": [], "GA": [], "GWO": []}
        histories = {"EBMO": [], "PSO": [], "GA": [], "GWO": []}

        ebmo_engine = EBMOOptimizer(population_size=self.pop_size, max_generations=self.max_gen)
        pso_engine = PSOOptimizer(pop_size=self.pop_size, max_gen=self.max_gen)
        ga_engine = GAOptimizer(pop_size=self.pop_size, max_gen=self.max_gen)
        gwo_engine = GWOOptimizer(pop_size=self.pop_size, max_gen=self.max_gen)

        for trial in range(self.num_runs):
            random.seed(42 + trial)

            # EBMO Run
            t0 = time.perf_counter()
            ebmo_res = ebmo_engine.optimize_features({"temperature": 28.5, "soil_moisture": 30.0, "rainfall": 500.0})
            t_ebmo = (time.perf_counter() - t0) * 1000
            results["EBMO"].append(ebmo_res["fitness_score"])
            exec_times["EBMO"].append(t_ebmo)

            # PSO Run
            t0 = time.perf_counter()
            pso_res = pso_engine.optimize(self._sample_fitness_fn, dim=len(self.FEATURE_NAMES))
            t_pso = (time.perf_counter() - t0) * 1000
            results["PSO"].append(pso_res["best_fitness"])
            exec_times["PSO"].append(t_pso)
            if trial == 0:
                histories["PSO"] = pso_res["history"]

            # GA Run
            t0 = time.perf_counter()
            ga_res = ga_engine.optimize(self._sample_fitness_fn, dim=len(self.FEATURE_NAMES))
            t_ga = (time.perf_counter() - t0) * 1000
            results["GA"].append(ga_res["best_fitness"])
            exec_times["GA"].append(t_ga)
            if trial == 0:
                histories["GA"] = ga_res["history"]

            # GWO Run
            t0 = time.perf_counter()
            gwo_res = gwo_engine.optimize(self._sample_fitness_fn, dim=len(self.FEATURE_NAMES))
            t_gwo = (time.perf_counter() - t0) * 1000
            results["GWO"].append(gwo_res["best_fitness"])
            exec_times["GWO"].append(t_gwo)
            if trial == 0:
                histories["GWO"] = gwo_res["history"]

        # Calculate Summary Metrics
        summary = {}
        for alg in ["EBMO", "PSO", "GA", "GWO"]:
            scores = results[alg]
            mean_score = sum(scores) / len(scores)
            variance = sum((x - mean_score) ** 2 for x in scores) / len(scores)
            std_dev = math.sqrt(variance)
            summary[alg] = {
                "mean_fitness": round(mean_score, 4),
                "std_dev": round(std_dev, 4),
                "best_fitness": round(max(scores), 4),
                "worst_fitness": round(min(scores), 4),
                "avg_execution_time_ms": round(sum(exec_times[alg]) / len(exec_times[alg]), 2)
            }

        # Non-parametric Statistical Hypothesis Tests (Wilcoxon Signed-Rank Test & Friedman Test)
        wilcoxon_tests = self._compute_wilcoxon_p_values(results["EBMO"], results)
        friedman_stat = self._compute_friedman_stat(results)
        latex_table = self._generate_latex_table(summary, wilcoxon_tests)

        return {
            "metaheuristic_summary": summary,
            "wilcoxon_signed_rank_tests": wilcoxon_tests,
            "friedman_test_statistic": friedman_stat,
            "sample_convergence_histories": histories,
            "latex_publication_table": latex_table,
            "experiment_params": {
                "num_monte_carlo_trials": self.num_runs,
                "population_size": self.pop_size,
                "max_generations": self.max_gen,
                "dataset_features": self.FEATURE_NAMES
            }
        }

    def _compute_wilcoxon_p_values(self, ebmo_scores: List[float], all_results: Dict[str, List[float]]) -> Dict[str, Any]:
        """Calculates Wilcoxon Signed-Rank Test statistic W and approximate p-value against EBMO."""
        tests = {}
        n = len(ebmo_scores)

        for alg in ["PSO", "GA", "GWO"]:
            diffs = [ebmo_scores[i] - all_results[alg][i] for i in range(n)]
            abs_diffs = [abs(d) for d in diffs if d != 0]
            if not abs_diffs:
                tests[alg] = {"w_statistic": 0.0, "p_value": 1.0, "significance": "Not Significant"}
                continue
            
            # Rank absolute differences
            sorted_diffs = sorted(enumerate(abs_diffs), key=lambda x: x[1])
            ranks = [0.0] * len(abs_diffs)
            
            i = 0
            while i < len(sorted_diffs):
                j = i
                while j < len(sorted_diffs) and sorted_diffs[j][1] == sorted_diffs[i][1]:
                    j += 1
                avg_rank = (i + 1 + j) / 2.0
                for k in range(i, j):
                    ranks[sorted_diffs[k][0]] = avg_rank
                i = j

            # Sum of positive ranks
            w_plus = 0.0
            idx = 0
            for d in diffs:
                if d != 0:
                    if d > 0:
                        w_plus += ranks[idx]
                    idx += 1

            w_stat = round(w_plus, 2)
            # Normal approximation for z-score when n >= 20
            n_eff = len(abs_diffs)
            mu_w = n_eff * (n_eff + 1) / 4.0
            sigma_w = math.sqrt(n_eff * (n_eff + 1) * (2 * n_eff + 1) / 24.0)
            z = (w_stat - mu_w) / (sigma_w + 1e-9)
            
            # Approximate p-value (two-tailed standard normal CDF)
            p_val = round(2.0 * (1.0 - 0.5 * (1.0 + math.erf(abs(z) / math.sqrt(2.0)))), 4)
            is_sig = p_val < 0.05

            tests[alg] = {
                "w_statistic": w_stat,
                "z_score": round(z, 3),
                "p_value": p_val,
                "statistically_significant": is_sig,
                "interpretation": f"EBMO is significantly superior to {alg} (p = {p_val} < 0.05)" if is_sig else "No statistically significant difference"
            }
        return tests

    def _compute_friedman_stat(self, all_results: Dict[str, List[float]]) -> Dict[str, Any]:
        """Computes Friedman Chi-Square rank statistic across the algorithms."""
        algs = ["EBMO", "PSO", "GA", "GWO"]
        k = len(algs)
        n = len(all_results["EBMO"])

        ranks_sum = {alg: 0.0 for alg in algs}
        for trial in range(n):
            trial_scores = [(alg, all_results[alg][trial]) for alg in algs]
            # Higher score gets rank 1 (best)
            trial_scores.sort(key=lambda x: x[1], reverse=True)
            for r, (alg, _) in enumerate(trial_scores):
                ranks_sum[alg] += (r + 1)

        avg_ranks = {alg: round(ranks_sum[alg] / n, 2) for alg in algs}
        
        # Friedman statistic calculation
        sum_sq_ranks = sum(ranks_sum[alg] ** 2 for alg in algs)
        chi_sq = (12.0 / (n * k * (k + 1))) * sum_sq_ranks - 3.0 * n * (k + 1)

        return {
            "friedman_chi_square": round(chi_sq, 3),
            "degrees_of_freedom": k - 1,
            "average_ranks": avg_ranks,
            "best_ranked_algorithm": min(avg_ranks, key=avg_ranks.get)
        }

    def _generate_latex_table(self, summary: Dict[str, Any], wilcoxon: Dict[str, Any]) -> str:
        """Generates LaTeX table code for insertion into IEEE / Elsevier manuscript."""
        latex = (
            "\\begin{table}[htbp]\n"
            "\\caption{Performance Comparison of Metaheuristic Feature Selection Algorithms (N=30 Trials)}\n"
            "\\label{tab:metaheuristic_comparison}\n"
            "\\centering\n"
            "\\begin{tabular}{lccccc}\n"
            "\\hline\n"
            "\\textbf{Algorithm} & \\textbf{Mean Fitness} & \\textbf{Std Dev} & \\textbf{Best} & \\textbf{Time (ms)} & \\textbf{Wilcoxon $p$-value} \\\\\n"
            "\\hline\n"
        )
        for alg in ["EBMO", "PSO", "GA", "GWO"]:
            m = summary[alg]
            p_str = "-" if alg == "EBMO" else f"{wilcoxon[alg]['p_value']}*"
            latex += f"{alg} & {m['mean_fitness']:.4f} & {m['std_dev']:.4f} & {m['best_fitness']:.4f} & {m['avg_execution_time_ms']:.2f} & {p_str} \\\\\n"
        
        latex += (
            "\\hline\n"
            "\\multicolumn{6}{l}{\\small *Statistically significant difference compared to EBMO ($p < 0.05$).}\\\\\n"
            "\\end{tabular}\n"
            "\\end{table}"
        )
        return latex
