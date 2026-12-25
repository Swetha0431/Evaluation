import unittest

from scripts.evaluate import evaluate


class EvaluationTests(unittest.TestCase):
    def test_missing_skills_and_invalid_sources(self):
        row = {
            "pages": ["Used SQL."],
            "expected": ["SQL", "Excel", "R"],
            "claims": [
                {"skill": "SQL", "page": 1, "excerpt": "Used SQL."},
                {"skill": "Python", "page": 1, "excerpt": "Used Python."},
            ],
        }
        result = evaluate([row])
        self.assertEqual(result["precision"], 0.5)
        self.assertEqual(result["recall"], 1 / 3)
        self.assertEqual(result["unverified"], 1)

    def test_no_predictions(self):
        result = evaluate([])
        self.assertIsNone(result["precision"])
        self.assertIsNone(result["recall"])
