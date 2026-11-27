"""
Run Paper Experiments CLI Script.
Executes 30 Monte Carlo trials across EBMO, PSO, GA, and GWO algorithms.
Outputs statistical significance metrics (Wilcoxon, Friedman) and LaTeX table code.
"""

import os
import sys
import json

# Add backend root to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from services.paper_benchmark_engine import PaperBenchmarkSuite


def main():
    print("=================================================================")
    print(" 🧪 SMARTAGRICULTURE RESEARCH PAPER BENCHMARK SUITE (N=30 RUNS) ")
    print("=================================================================\n")

    suite = PaperBenchmarkSuite(num_runs=30, pop_size=20, max_gen=15)
    results = suite.run_benchmark()

    print("📊 METAHEURISTIC PERFORMANCE SUMMARY:")
    print("-" * 65)
    print(f"{'Algorithm':<12} | {'Mean Fitness':<12} | {'Std Dev':<10} | {'Best':<8} | {'Time (ms)':<10}")
    print("-" * 65)

    summary = results["metaheuristic_summary"]
    for alg in ["EBMO", "PSO", "GA", "GWO"]:
        m = summary[alg]
        print(f"{alg:<12} | {m['mean_fitness']:<12.4f} | {m['std_dev']:<10.4f} | {m['best_fitness']:<8.4f} | {m['avg_execution_time_ms']:<10.2f}")
    print("-" * 65)

    print("\n🔬 WILCOXON SIGNED-RANK TEST RESULTS (EBMO vs Baselines):")
    print("-" * 65)
    for alg, test in results["wilcoxon_signed_rank_tests"].items():
        print(f"EBMO vs {alg:<5}: W = {test['w_statistic']:<7} | z = {test['z_score']:<6} | p-val = {test['p_value']:<6} | Sig: {test['statistically_significant']}")
        print(f"  └─> {test['interpretation']}")

    print("\n🏆 FRIEDMAN RANKING TEST:")
    friedman = results["friedman_test_statistic"]
    print(f"Chi-Square Stat = {friedman['friedman_chi_square']} (df = {friedman['degrees_of_freedom']})")
    print("Average Ranks (Lower is better):")
    for alg, rank in friedman["average_ranks"].items():
        print(f"  • {alg:<6}: Rank {rank}")
    print(f"Best Performing Algorithm: {friedman['best_ranked_algorithm']}")

    print("\n📄 LATEX PUBLICATION TABLE CODE:")
    print("=" * 65)
    print(results["latex_publication_table"])
    print("=" * 65)


if __name__ == "__main__":
    main()
