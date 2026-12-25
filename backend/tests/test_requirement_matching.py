import unittest
from unittest.mock import patch

from backend.app.matching import analyze
from backend.app.reviews import decode_evidence


class RequirementMatchingTests(unittest.TestCase):
    def test_saved_explanation_uses_current_spelling_without_changing_source(self):
        old_word = "re" + "\u0301" + "sume" + "\u0301"
        saved = {
            "explanation": f"Found {old_word} evidence for 0 of 4 scored criteria.",
            "evidence": [{"excerpt": old_word}],
            "score": 0,
        }
        display = decode_evidence(saved)
        self.assertEqual(
            display["explanation"], "Found resume evidence for 0 of 4 scored criteria."
        )
        self.assertEqual(display["evidence"], saved["evidence"])
        self.assertIn(old_word, saved["explanation"])
        self.assertEqual(display["score"], 0)

    def score(self, resume, criteria, confirmed=False):
        with (
            patch("backend.app.matching.extract", return_value=resume),
            patch("backend.app.matching.add_followup"),
        ):
            return analyze(b"", criteria, confirmed)

    def test_description_prose_does_not_dilute_required_skills(self):
        resume = "Built a Nodejs API using TypeScript and MySQL."
        simple = self.score(resume, "Node.js TypeScript MySQL")
        long = self.score(
            resume,
            "We are looking for a motivated backend engineer. Required skills: Node.js, TypeScript and MySQL.",
        )
        self.assertEqual(simple["score"], 100)
        self.assertEqual(long["score"], simple["score"])

    def test_required_and_preferred_evidence(self):
        result = self.score(
            "Built a Node.js API.", "Node.js\nPreferred: MySQL", confirmed=True
        )
        self.assertEqual(result["score"], 67)
        self.assertEqual(result["missing"], ["MySQL"])
        self.assertIn("Node.js API", result["evidence"][0]["excerpt"])

    def test_unrelated_resume_and_unstructured_job(self):
        self.assertEqual(
            self.score("Built a Java API.", "Node.js TypeScript MySQL")["score"], 0
        )
        self.assertEqual(
            self.score("Built a Java API.", "We are looking for a backend engineer.")[
                "decision"
            ],
            "insufficient_evidence",
        )

    def test_configured_aliases_count_as_one_criterion(self):
        config = "Node.js | NodeJS\nPreferred: Relational databases | PostgreSQL"
        result = self.score(
            "Built NodeJS services and optimized PostgreSQL queries.",
            config,
            confirmed=True,
        )
        self.assertEqual(result["score"], 100)
        self.assertEqual(result["matched"], ["Node.js", "Relational databases"])
        self.assertEqual(len(result["evidence"]), 2)
        unrelated = self.score(
            "Built Java services with MongoDB.", config, confirmed=True
        )
        self.assertEqual(unrelated["score"], 0)

    def test_experience_bounds_and_missing_duration(self):
        criteria = (
            "Node.js\nMinimum experience: 3 years\nExperience target maximum: 5 years"
        )
        strong = self.score(
            "Node.js developer with 7 years of experience.", criteria, confirmed=True
        )
        self.assertEqual(strong["score"], 100)
        self.assertEqual(
            strong["experience"], {"stated_years": 7, "minimum": 3, "target_maximum": 5}
        )
        partial = self.score(
            "Built Node.js APIs. Two projects delivered.", criteria, confirmed=True
        )
        self.assertEqual(partial["score"], 50)
        self.assertIsNone(partial["experience"]["stated_years"])
        low = self.score(
            "Node.js developer with 2 years of experience.", criteria, confirmed=True
        )
        self.assertEqual(low["score"], 50)
        self.assertEqual(low["experience"]["stated_years"], 2)

    def test_job_fields_create_distinct_required_and_preferred_criteria(self):
        from backend.app.jobs import Job, structured_requirements

        criteria = structured_requirements(
            Job(
                title="Backend developer",
                description="Job overview",
                technical_skills="Node.js | NodeJS",
                work_skills="API design",
                related_roles="Backend Developer\nSoftware Engineer",
                preferred_qualifications="PostgreSQL",
                experience_min=3,
                experience_max=5,
            )
        )
        result = self.score(
            "Backend Developer with 4 years of experience. NodeJS, API design and PostgreSQL.",
            criteria,
            confirmed=True,
        )
        self.assertEqual(result["score"], 100)
        self.assertEqual(len(result["evidence"]), 5)
