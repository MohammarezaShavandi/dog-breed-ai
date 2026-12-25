import json
import tempfile
import unittest
from pathlib import Path

from breed_data.build_breeds import build, parse_en, parse_fa, slugify

ROOT = Path(__file__).resolve().parents[1]
EN, FA, LABELS = ROOT / "breed_data" / "breeds.psv", ROOT / "breed_data" / "breeds_fa.psv", ROOT / "artifacts" / "labels.json"


class BreedDataTests(unittest.TestCase):
    def test_every_model_class_has_exactly_one_profile_in_both_languages_in_label_order(self):
        data = build(EN, FA, LABELS)
        names = json.loads(LABELS.read_text())["class_names"]
        self.assertEqual([d["name"] for d in data], names)
        self.assertEqual(len(data), 120)
        self.assertEqual(len({d["slug"] for d in data}), 120)

    def test_profiles_are_complete(self):
        for d in build(EN, FA, LABELS):
            for lang in ("en", "fa"):
                self.assertGreaterEqual(len(d[lang]["temperament"]), 2, d["name"])
                self.assertTrue(d[lang]["origin"] and d[lang]["physical"], d["name"])
            self.assertEqual(len(d["en"]["temperament"]), len(d["fa"]["temperament"]), d["name"])

    def test_descriptions_are_substantial(self):
        data = build(EN, FA, LABELS)
        avg_en = sum(len(d["en"]["description"]) for d in data) / 120
        self.assertGreater(avg_en, 190, "English descriptions should be several sentences, not one line")

    def test_wild_canids_are_flagged_and_only_they(self):
        data = build(EN, FA, LABELS)
        self.assertEqual({d["name"] for d in data if d["wild"]}, {"Dingo", "Dhole", "African hunting dog"})
        self.assertTrue(all((d["living"] == "wild") == d["wild"] for d in data))

    def test_slugify_matches_frontend_rule(self):
        self.assertEqual(slugify("Black-and-tan coonhound"), "black-and-tan-coonhound")
        self.assertEqual(slugify("Greater Swiss Mountain dog"), "greater-swiss-mountain-dog")

    def test_missing_or_unknown_breed_is_rejected_in_either_language(self):
        with tempfile.TemporaryDirectory() as tmp:
            en, fa = Path(tmp) / "e.psv", Path(tmp) / "f.psv"
            en_lines, fa_lines = EN.read_text(encoding="utf-8").splitlines(), FA.read_text(encoding="utf-8").splitlines()
            en.write_text("\n".join(l for l in en_lines if not l.startswith("Pug|")), encoding="utf-8")
            fa.write_text("\n".join(fa_lines), encoding="utf-8")
            with self.assertRaises(ValueError) as cm:
                build(en, fa, LABELS)
            self.assertIn("Pug", str(cm.exception))
            en.write_text("\n".join(en_lines), encoding="utf-8")
            fa.write_text("\n".join(l for l in fa_lines if not l.startswith("Pug|")), encoding="utf-8")
            with self.assertRaises(ValueError) as cm:
                build(en, fa, LABELS)
            self.assertIn("Persian", str(cm.exception))

    def test_untranslated_persian_field_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            fa = Path(tmp) / "f.psv"
            fa.write_text("Pug|Pug|China|a, b|c|" + "d" * 80 + "\n", encoding="utf-8")
            with self.assertRaises(ValueError):
                parse_fa(fa)

    def test_invalid_rating_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            en = Path(tmp) / "e.psv"
            row = "Pug|China|Small|extreme|low|apartment|-|a, b|c|" + "d" * 90
            en.write_text(row + "\n", encoding="utf-8")
            with self.assertRaises(ValueError):
                parse_en(en)


if __name__ == "__main__":
    unittest.main()
