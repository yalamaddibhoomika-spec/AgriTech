from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from services.paper_benchmark_engine import PaperBenchmarkSuite

router = APIRouter()

# Global cache for benchmark results to avoid re-running intensive 30-run suite on every request
_BENCHMARK_CACHE = None

@router.get("/benchmark")
def get_paper_benchmark(
    num_runs: int = Query(30, ge=5, le=100, description="Number of Monte Carlo trials"),
    pop_size: int = Query(20, ge=10, le=100, description="Population size per algorithm"),
    max_gen: int = Query(15, ge=5, le=100, description="Generations per run"),
    force_refresh: bool = Query(False, description="Force re-running the benchmark suite")
):
    """
    Executes or retrieves cached comparative metaheuristic benchmark suite for paper publication.
    Evaluates EBMO vs PSO, GA, and GWO with Wilcoxon signed-rank and Friedman statistical tests.
    """
    global _BENCHMARK_CACHE
    try:
        if _BENCHMARK_CACHE is not None and not force_refresh and num_runs == 30:
            return _BENCHMARK_CACHE

        suite = PaperBenchmarkSuite(num_runs=num_runs, pop_size=pop_size, max_gen=max_gen)
        results = suite.run_benchmark()
        
        if num_runs == 30:
            _BENCHMARK_CACHE = results
            
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Paper benchmark execution failed: {str(e)}")


@router.get("/export-latex")
def get_latex_table(
    num_runs: int = Query(30, ge=5, le=100)
):
    """
    Returns publication-ready LaTeX table code formatted for IEEE/Elsevier manuscript submission.
    """
    try:
        suite = PaperBenchmarkSuite(num_runs=num_runs)
        results = suite.run_benchmark()
        return {
            "latex_code": results["latex_publication_table"],
            "caption": "Performance Comparison of Metaheuristic Feature Selection Algorithms (N=30 Trials)",
            "label": "tab:metaheuristic_comparison"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"LaTeX export failed: {str(e)}")
