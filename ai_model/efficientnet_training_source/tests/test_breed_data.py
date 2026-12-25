import json
import tempfile
import unittest
from pathlib import Path

from breed_data.build_breeds import build, parse_psv, slugify

ROOT = Path(__file__).resolve().parents[1]
PSV, LABELS = ROOT / "breed_data" / "breeds.psv", ROOT / "artifacts" / "labels.json"


class BreedDataTests(unittest.TestCase):
    def test_every_model_class_has_exactly_one_profile_in_label_order(self):
        data = build(PSV, LABELS)
        names = json.loads(LABELS.read_text())["class_names"]
        self.assertEqual([d["name"] for d in data], names)
        self.assertEqual(len(data), 120)
        self.assertEqual(len({d["slug"] for d in data}), 120)

    def test_profiles_are_complete_and_reasonable(self):
        for d in build(PSV, LABELS):
            self.assertGreaterEqual(len(d["temperament"]), 2, d["name"])
            self.assertTrue(d["origin"] and d["physical"] and d["home"], d["name"])
            self.assertTrue(40 <= len(d["description"]) <= 260, d["name"])

    def test_wild_canids_are_flagged(self):
        wild = {d["name"] for d in build(PSV, LABELS) if d["wild"]}
        self.assertEqual(wild, {"Dingo", "Dhole", "African hunting dog"})

    def test_slugify_matches_frontend_rule(self):
        self.assertEqual(slugify("Black-and-tan coonhound"), "black-and-tan-coonhound")
        self.assertEqual(slugify("Greater Swiss Mountain dog"), "greater-swiss-mountain-dog")

    def test_missing_or_unknown_breed_is_rejected(self):
        lines = [l for l in PSV.read_text(encoding="utf-8").splitlines() if not l.startswith("Pug|")]
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "b.psv"
            p.write_text("\n".join(lines), encoding="utf-8")
            with self.assertRaises(ValueError) as cm:
                build(p, LABELS)
            self.assertIn("Pug", str(cm.exception))
            p.write_text(PSV.read_text(encoding="utf-8") + "Not a dog|X|Small|a, b|c|d|e\n", encoding="utf-8")
            with self.assertRaises(ValueError):
                build(p, LABELS)

    def test_bad_size_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "b.psv"
            p.write_text("Pug|China|Tiny|a, b|c|d|e\n", encoding="utf-8")
            with self.assertRaises(ValueError):
                parse_psv(p)


if __name__ == "__main__":
    unittest.main()
