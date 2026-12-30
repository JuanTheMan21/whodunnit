"""Only whole cases go online, and a day that has been promised never changes its case."""

from __future__ import annotations

import json

from casegen.publish import calendar, missing, needed, spoken
from casegen.release import release
from casegen.write_case import TOON

CASE = TOON / "case" / "silent-night.json"


def test_a_case_needs_its_film_its_people_and_the_shared_lines():
    keys = needed(CASE)
    assert {"film_place", "film_bob", "bob_saw", "feba_last", "juan_caught", "confession"} <= keys
    assert any(k.startswith("every/") for k in keys)
    assert len([k for k in keys if "/" not in k]) == 7 + 4 * 6 + 1


def test_one_missing_recording_is_noticed(tmp_path):
    for k in needed(CASE):
        f = tmp_path / (f"{k}.mp3" if "/" in k else f"{CASE.stem}/{k}.mp3")
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_bytes(b"x")
    said = {k: ["a voice", text] for k, text in spoken(CASE).items()}
    (tmp_path / CASE.stem / "words.json").write_text(json.dumps(said), "utf-8")
    assert missing(CASE, tmp_path) == []
    said["feba_last"][1] = "What the line said before it was mended."
    (tmp_path / CASE.stem / "words.json").write_text(json.dumps(said), "utf-8")
    assert missing(CASE, tmp_path) == ["feba_last"]
    said["feba_last"][1] = spoken(CASE)["feba_last"]
    (tmp_path / CASE.stem / "words.json").write_text(json.dumps(said), "utf-8")
    (tmp_path / CASE.stem / "bob_saw.mp3").unlink()
    assert missing(CASE, tmp_path) == ["bob_saw"]


def test_every_release_has_a_folder_of_its_own(tmp_path):
    def built(name: str, code: str) -> tuple[str, str]:
        site = tmp_path / name
        for d in ("src", "app"):
            (site / d).mkdir(parents=True)
            (site / d / f"{d}.js").write_text(code, "utf-8")
        (site / "index.html").write_text(
            '<script type="module" src="app/app.js"></script>', "utf-8"
        )
        stamp = release(site)
        assert (site / "v" / stamp / "src" / "src.js").read_text("utf-8") == code
        return stamp, (site / "index.html").read_text("utf-8")

    one, page = built("one", "1")
    assert f'src="v/{one}/app/app.js"' in page
    assert built("same", "1")[0] == one and built("two", "2")[0] != one


def test_promised_days_keep_their_case():
    assert calendar(None, "2026-12-28", ["a", "b"]) == {"first": "2026-12-28", "order": ["a", "b"]}
    old = {"first": "2026-12-28", "order": ["b", "a"]}
    assert calendar(old, "2027-01-05", ["a", "b", "c"]) == {
        "first": "2026-12-28",
        "order": ["b", "a", "c"],
    }
    assert calendar(old, "2026-12-28", ["c"])["order"] == ["b", "a", "c"]


def test_cases_that_look_alike_are_kept_apart():
    alike = {"a": {"space"}, "b": {"space"}, "c": {"river"}, "d": {"river"}, "e": {"zoo"}}
    order = calendar(None, "2026-12-28", list("abcde"), alike)["order"]
    assert sorted(order) == list("abcde")
    assert abs(order.index("a") - order.index("b")) > 1
    assert abs(order.index("c") - order.index("d")) > 1
