"""
Enhanced Barnacles Mating Optimization (EBMO) Algorithm Service
Project 62 Feature: Bio-inspired metaheuristic feature extraction & optimization algorithm
for agricultural soil, weather, and crop datasets.
"""

import math
import random
from typing import Dict, Any, List


class EBMOOptimizer:
    """
    Enhanced Barnacles Mating Optimization (EBMO) Algorithm
    Optimizes feature selection weights across agricultural variables:
    [Nitrogen, Phosphorus, Potassium, Soil Moisture, Temperature, Humidity, Rainfall, pH]
    """

    FEATURE_NAMES = [
        "nitrogen_n",
        "phosphorus_p",
        "potassium_k",
        "soil_moisture",
        "temperature",
        "humidity",
        "rainfall",
        "ph_level"
    ]

    def __init__(self, population_size: int = 20, max_generations: int = 15, penis_length: float = 7.0):
        self.pop_size = population_size
        self.max_gen = max_generations
        self.penis_length = penis_length  # Mating distance threshold parameter

    def optimize_features(self, input_features: Dict[str, Any]) -> Dict[str, Any]:
        """
        Executes EBMO feature selection & optimization loop.
        Returns optimized feature weights, top selected features, and fitness improvement metric.
        """
        random.seed(42)  # For deterministic reproducibility
        dim = len(self.FEATURE_NAMES)
        
        # Step 1: Initialize Barnacle Population (candidate feature weights [0, 1])
        population = [[random.random() for _ in range(dim)] for _ in range(self.pop_size)]
        
        best_solution = None
        best_fitness = -1.0
        
        # Step 2: Main EBMO Optimization Loop
        for gen in range(self.max_gen):
            # Sort population by fitness
            fitness_scores = [self._evaluate_fitness(ind, input_features) for ind in population]
            sorted_indices = sorted(range(self.pop_size), key=lambda i: fitness_scores[i], reverse=True)
            population = [population[i] for i in sorted_indices]
            fitness_scores = [fitness_scores[i] for i in sorted_indices]
            
            if fitness_scores[0] > best_fitness:
                best_fitness = fitness_scores[0]
                best_solution = list(population[0])

            # Mating & Offspring Generation
            new_population = []
            for i in range(self.pop_size):
                # Select mating partner based on penis length parameter (d <= PL)
                k1 = i
                k2 = (i + int(random.uniform(1, self.penis_length))) % self.pop_size
                
                parent1 = population[k1]
                parent2 = population[k2]
                
                # Barnacles Crossover Operator
                p = random.random()
                offspring = [
                    p * parent1[d] + (1 - p) * parent2[d]
                    for d in range(dim)
                ]
                
                # Enhanced Mutation Operator (Gaussian perturbation for exploitation)
                if random.random() < 0.15:
                    mutate_idx = random.randint(0, dim - 1)
                    offspring[mutate_idx] = max(0.0, min(1.0, offspring[mutate_idx] + random.gauss(0, 0.1)))
                
                new_population.append(offspring)
            
            population = new_population

        # Normalize best feature weights
        total_weight = sum(best_solution) if sum(best_solution) > 0 else 1.0
        normalized_weights = {
            self.FEATURE_NAMES[i]: round(best_solution[i] / total_weight, 4)
            for i in range(dim)
        }
        
        # Rank features
        ranked_features = sorted(normalized_weights.items(), key=lambda x: x[1], reverse=True)

        return {
            "algorithm": "Enhanced Barnacles Mating Optimization (EBMO)",
            "iterations_completed": self.max_gen,
            "population_size": self.pop_size,
            "penis_length_parameter": self.penis_length,
            "fitness_score": round(best_fitness, 4),
            "feature_weights": normalized_weights,
            "top_features": [f[0] for f in ranked_features[:4]],
            "optimization_summary": (
                f"EBMO algorithm completed {self.max_gen} generations. "
                f"Top optimized features: {', '.join([f[0] for f in ranked_features[:3]])}."
            )
        }

    def _evaluate_fitness(self, weights: List[float], inputs: Dict[str, Any]) -> float:
        """Evaluates fitness score for a candidate feature selection vector."""
        temp = float(inputs.get("temperature", 28.5))
        moisture = float(inputs.get("soil_moisture", 30.0))
        rainfall = float(inputs.get("rainfall", 500.0))
        
        # Domain heuristic scoring: higher weight to critical limiting factors (moisture & temp)
        score = (
            weights[3] * (1.0 if moisture < 25 else 0.8) +
            weights[4] * (1.0 if temp > 32 else 0.7) +
            weights[6] * (1.0 if rainfall < 400 else 0.6) +
            sum(weights) * 0.1
        )
        return score
