"""Section 02 checks for scraper/scrape_places.py (OC-202 categories, OC-203 retries).
No network and no API key: urlopen and sleep are replaced. Run: python3 -m unittest tests/section02/test_scraper.py"""
import io
import json
import sys
import unittest
import urllib.error
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scraper"))
import scrape_places as sp  # noqa: E402


class Resp(io.BytesIO):
    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


def http_error(code):
    return urllib.error.HTTPError("https://places.example/x", code, "err", {}, io.BytesIO(b'{"error":"x"}'))


class Categories(unittest.TestCase):
    def test_supermarket_is_its_own_category(self):
        # Google tags supermarkets grocery_store as well; supermarket must win.
        self.assertEqual(sp.guess_category(["grocery_store", "supermarket", "store"], "supermarket"), "Supermarket")
        self.assertEqual(sp.guess_category(["hypermarket"], "hyper"), "Supermarket")
        self.assertEqual(sp.guess_category(["grocery_store"], "baqala"), "Grocery")

    def test_natural_and_outdoor(self):
        self.assertEqual(sp.guess_category(["national_park", "park"], "wadi"), "Natural landscape")
        self.assertEqual(sp.guess_category(["hiking_area"], "trail"), "Natural landscape")
        self.assertEqual(sp.guess_category(["botanical_garden"], "garden"), "Park")
        self.assertEqual(sp.guess_category(["park"], "park"), "Park")

    def test_every_scraper_category_maps_to_an_import_category(self):
        # src-import.js turns the CSV's category into a location category; nothing should fall back silently.
        src = (Path(__file__).resolve().parents[2] / "locationati/js/src-import.js").read_text(encoding="utf-8")
        cats = {c for _, c in sp.CATEGORY_MAP}
        missing = sorted(c for c in cats if f'"{c}":' not in src)
        self.assertEqual(missing, [])


class Retries(unittest.TestCase):
    def test_retries_on_rate_limit_then_succeeds(self):
        calls = [http_error(429), http_error(503), Resp(json.dumps({"places": [1]}).encode())]
        with mock.patch.object(sp.urllib.request, "urlopen", side_effect=calls) as uo, mock.patch.object(sp.time, "sleep") as sl:
            self.assertEqual(sp.post_json("https://x", {}, {}), {"places": [1]})
        self.assertEqual(uo.call_count, 3)
        self.assertEqual([c.args[0] for c in sl.call_args_list], [1, 2])   # backs off 1 s, then 2 s

    def test_gives_up_after_four_tries(self):
        with mock.patch.object(sp.urllib.request, "urlopen", side_effect=[http_error(500)] * 4) as uo, mock.patch.object(sp.time, "sleep"):
            with self.assertRaises(SystemExit) as e:
                sp.post_json("https://x", {}, {})
        self.assertEqual(uo.call_count, 4)
        self.assertIn("500", str(e.exception))

    def test_does_not_retry_a_refused_key(self):
        with mock.patch.object(sp.urllib.request, "urlopen", side_effect=[http_error(403)]) as uo, mock.patch.object(sp.time, "sleep") as sl:
            with self.assertRaises(SystemExit):
                sp.post_json("https://x", {}, {})
        self.assertEqual(uo.call_count, 1)
        sl.assert_not_called()

    def test_network_error_retries(self):
        calls = [urllib.error.URLError("reset"), Resp(b"{}")]
        with mock.patch.object(sp.urllib.request, "urlopen", side_effect=calls), mock.patch.object(sp.time, "sleep"):
            self.assertEqual(sp.post_json("https://x", {}, {}), {})


if __name__ == "__main__":
    unittest.main()
