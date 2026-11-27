"""
Leaf Pathology & Data-Driven Vision Diagnostic Tests
Validates that leaf diagnosis is 100% data-driven with zero rule-based/filename heuristics.
"""

import os
import sys
import unittest
import numpy as np
from PIL import Image
import io

# Add backend directory to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from services.leaf_disease_service import LeafDiseaseService, _ModelLoader, _FeatureModelLoader


class TestLeafDiseaseService(unittest.TestCase):

    def setUp(self):
        self.sample_dir = os.path.abspath(
            os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "public", "sample_leaves")
        )

    def test_model_status_is_data_driven(self):
        """Verifies that model status reports zero rule-based fallback and active data models."""
        status = LeafDiseaseService.get_model_status()
        self.assertTrue(status["model_loaded"], "At least one data model must be loaded")
        self.assertFalse(status["rule_based_fallback"], "Must NOT use rule-based fallback")
        self.assertTrue(status["data_feature_model"]["ready"], "Data feature model must be active")
        self.assertTrue(status["data_feature_model"]["dataset_available"], "Dataset must be present")
        self.assertEqual(status["data_feature_model"]["classes_count"], 13)

    def test_no_filename_keyword_dependency(self):
        """
        Verifies that diagnosis depends on pixel data and optical features,
        NEVER on the filename string.
        """
        # Create a plain green image named with a deceptive filename
        img = Image.new("RGB", (224, 224), color=(34, 139, 34))
        buf = io.BytesIO()
        img.save(buf, format="JPEG")
        data = buf.getvalue()

        # Filename says "blight_rust_tikka.jpg" but image is completely healthy green
        res = LeafDiseaseService.analyze_leaf_image(data, "blight_rust_tikka.jpg")
        self.assertTrue(res["success"])
        # Should identify as Healthy because pixels are green, ignoring deceptive filename
        self.assertEqual(res["disease_id"], "Healthy_Leaf")
        self.assertNotEqual(res["model_mode"], "cv_heuristic_fallback")

    def test_real_leaf_photo_samples(self):
        """Verifies that all 6 photographic leaf samples produce valid diagnostics."""
        self.assertTrue(os.path.exists(self.sample_dir), f"Sample dir not found: {self.sample_dir}")
        samples = os.listdir(self.sample_dir)
        self.assertGreaterEqual(len(samples), 6, "Must contain all 6 photographic benchmark samples")

        for sample_file in samples:
            if not sample_file.lower().endswith((".jpg", ".jpeg", ".png")):
                continue
            p = os.path.join(self.sample_dir, sample_file)
            with open(p, "rb") as f:
                img_bytes = f.read()

            res = LeafDiseaseService.analyze_leaf_image(img_bytes, sample_file)
            self.assertTrue(res["success"], f"Failed to diagnose {sample_file}")
            self.assertIn("disease_name", res)
            self.assertIn("confidence_score", res)
            self.assertIn("organic_remedies", res)
            self.assertGreater(len(res["organic_remedies"]), 0)
            self.assertNotEqual(res["model_mode"], "cv_heuristic_fallback")
            print(f"  [PASS] {sample_file:<26} -> {res['disease_name']} ({res['confidence_score']}%)")


if __name__ == "__main__":
    unittest.main()
