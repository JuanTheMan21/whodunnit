"""
F1 + F2 static validator for WHODUNIT.

F1 (TWO_SUSPECT_CLASH): Two DIFFERENT suspects contradict each other on the
same fact. A clue breaks the tie and identifies which one is lying = killer.

F2 (SELF_CONTRADICTION): ONE suspect contradicts themselves across two
interrogations. A clue confirms it was a deliberate lie, not a mistake.

In the logic_skeleton, F2 is signalled by clash = [suspect_id, suspect_id]
(same ID twice). F1 is signalled by clash = [id_a, id_b] where a != b.

Pure logic. No LLM, no network.
Run: python f1_validator.py
"""

from __future__ import annotations

from dataclasses import dataclass
from itertools import combinations


@dataclass
class Statement:
    suspect_id: int
    topic: str  # e.g. "whereabouts_9pm"
    claim_key: str  # short unique label for the claim


@dataclass
class Clue:
    id: int
    points_to_suspect_id: int | None
    is_red_herring: bool
    resolves_topic: str | None


@dataclass
class Case:
    formula: str
    killer_id: int
    suspects: list[int]
    statements: list[Statement]
    clues: list[Clue]
    solution_chain: dict  # {"clash":[a,b], "topic":str, "tiebreaker_clue":int, "convicts":int}


def find_f1_clashes(case: Case) -> list[tuple[int, int, str]]:
    """Two DIFFERENT suspects, same topic, different claim_key."""
    out = []
    for s1, s2 in combinations(case.statements, 2):
        if s1.topic == s2.topic and s1.suspect_id != s2.suspect_id and s1.claim_key != s2.claim_key:
            out.append((s1.suspect_id, s2.suspect_id, s1.topic))
    return out


def find_f2_contradictions(case: Case) -> list[tuple[int, str]]:
    """Same suspect, same topic, different claim_key across two statements."""
    out = []
    by_suspect_topic: dict[tuple, list[str]] = {}
    for s in case.statements:
        key = (s.suspect_id, s.topic)
        by_suspect_topic.setdefault(key, []).append(s.claim_key)
    for (sid, topic), keys in by_suspect_topic.items():
        if len(keys) >= 2 and len(set(keys)) >= 2:
            out.append((sid, topic))
    return out


def f1_convictions(case: Case) -> set[int]:
    """Everyone convictable via any clash + non-red-herring clue combo."""
    who = set()
    for a, b, topic in find_f1_clashes(case):
        for clue in case.clues:
            if clue.is_red_herring:
                continue
            if clue.resolves_topic == topic and clue.points_to_suspect_id in (a, b):
                who.add(clue.points_to_suspect_id)
    return who


def f2_convictions(case: Case) -> set[int]:
    """Everyone convictable via self-contradiction + confirming clue."""
    who = set()
    for sid, topic in find_f2_contradictions(case):
        for clue in case.clues:
            if clue.is_red_herring:
                continue
            if clue.resolves_topic == topic and clue.points_to_suspect_id == sid:
                who.add(sid)
    return who


def validate(case: Case) -> list[str]:
    """[] = valid. Otherwise returns list of failure reasons."""
    fails: list[str] = []
    sc = case.solution_chain
    a, b = sc.get("clash", [None, None])
    topic = sc.get("topic")
    tb = {c.id: c for c in case.clues}.get(sc.get("tiebreaker_clue"))
    is_f2 = a == b  # same id twice = self-contradiction formula

    # 1. FORMULA CONFORMANCE
    expected = "F2_SELF_CONTRADICTION" if is_f2 else "F1_TWO_SUSPECT_CLASH"
    if case.formula != expected:
        fails.append(f"formula: expected {expected}, got {case.formula}")

    if is_f2:
        contras = find_f2_contradictions(case)
        if not any(sid == a and t == topic for sid, t in contras):
            fails.append(f"formula: no self-contradiction found for suspect {a} on '{topic}'")
    else:
        clashes = find_f1_clashes(case)
        if not clashes:
            fails.append("formula: no cross-source clash exists (not an F1 case)")
        if not any({a, b} == {x, y} and topic == t for (x, y, t) in clashes):
            fails.append(f"formula: claimed clash {a}<->{b} on '{topic}' is not real")

    # 2. TIEBREAKER PRESENT
    if tb is None:
        fails.append(f"tiebreaker: clue {sc.get('tiebreaker_clue')} does not exist")
    else:
        if tb.is_red_herring:
            fails.append("tiebreaker: solution clue is a red herring (cannot convict)")
        if tb.resolves_topic != topic:
            fails.append(f"tiebreaker: clue does not resolve clash topic '{topic}'")
        if tb.points_to_suspect_id not in ([a] if is_f2 else [a, b]):
            fails.append("tiebreaker: clue does not point at the right suspect")

    # 3. SOLVABILITY — solution chain must convict the actual killer
    if sc.get("convicts") != case.killer_id:
        fails.append(
            f"solvability: chain convicts {sc.get('convicts')}, killer is {case.killer_id}"
        )

    # 4. UNIQUENESS — exactly one suspect convictable, and it's the killer
    convictable = f2_convictions(case) if is_f2 else f1_convictions(case)
    if len(convictable) == 0:
        fails.append("uniqueness: no suspect convictable (unsolvable)")
    elif len(convictable) > 1:
        fails.append(f"uniqueness: {sorted(convictable)} all convictable (>1 solution = unfair)")
    elif case.killer_id not in convictable:
        fails.append(f"uniqueness: convictable={convictable}, not killer {case.killer_id}")

    # 5. RED-HERRING FAIRNESS
    real_topics = {t for (_, _, t) in find_f1_clashes(case)}
    real_topics |= {t for (_, t) in find_f2_contradictions(case)}
    for clue in case.clues:
        if (
            clue.is_red_herring
            and clue.resolves_topic in real_topics
            and clue.points_to_suspect_id is not None
        ):
            fails.append(
                f"red-herring fairness: clue {clue.id} (herring) resolves "
                f"a real clash toward {clue.points_to_suspect_id}"
            )

    return fails


# ── SELF-TEST ────────────────────────────────────────────────────────────────
def _good_f1():
    return Case(
        formula="F1_TWO_SUSPECT_CLASH",
        killer_id=1,
        suspects=[1, 2, 3, 4],
        statements=[
            Statement(1, "where_9pm", "in_study"),
            Statement(2, "where_9pm", "in_garden"),  # clash with S1
            Statement(3, "where_9pm", "in_kitchen"),
            Statement(4, "where_9pm", "in_kitchen"),
        ],
        clues=[
            Clue(1, 1, False, "where_9pm"),
            Clue(2, 4, True, None),
            Clue(3, None, True, None),
        ],
        solution_chain={"clash": [1, 2], "topic": "where_9pm", "tiebreaker_clue": 1, "convicts": 1},
    )


def _good_f2():
    return Case(
        formula="F2_SELF_CONTRADICTION",
        killer_id=2,
        suspects=[1, 2, 3, 4],
        statements=[
            Statement(2, "where_9pm", "in_library"),  # S2 first claim
            Statement(2, "where_9pm", "in_garden"),  # S2 contradicts self
            Statement(1, "where_9pm", "in_kitchen"),
            Statement(3, "where_9pm", "in_kitchen"),
        ],
        clues=[
            Clue(1, 2, False, "where_9pm"),
            Clue(2, None, True, None),
            Clue(3, None, True, None),
        ],
        solution_chain={"clash": [2, 2], "topic": "where_9pm", "tiebreaker_clue": 1, "convicts": 2},
    )


if __name__ == "__main__":
    suite = [
        ("F1 GOOD", _good_f1(), True),
        ("F2 GOOD", _good_f2(), True),
        (
            "F1 BAD: no real clash",
            Case(
                "F1_TWO_SUSPECT_CLASH",
                1,
                [1, 2, 3, 4],
                [
                    Statement(1, "where_9pm", "in_study"),
                    Statement(2, "where_9pm", "in_study"),
                    Statement(3, "where_9pm", "in_kitchen"),
                    Statement(4, "where_9pm", "in_kitchen"),
                ],
                [
                    Clue(1, 1, False, "where_9pm"),
                    Clue(2, None, True, None),
                    Clue(3, None, True, None),
                ],
                {"clash": [1, 2], "topic": "where_9pm", "tiebreaker_clue": 1, "convicts": 1},
            ),
            False,
        ),
        (
            "F1 BAD: two solutions",
            Case(
                "F1_TWO_SUSPECT_CLASH",
                1,
                [1, 2, 3, 4],
                [
                    Statement(1, "where_9pm", "in_study"),
                    Statement(2, "where_9pm", "in_garden"),
                    Statement(3, "where_9pm", "in_woods"),
                    Statement(4, "where_9pm", "in_kitchen"),
                ],
                [
                    Clue(1, 1, False, "where_9pm"),
                    Clue(2, 3, False, "where_9pm"),
                    Clue(3, None, True, None),
                ],
                {"clash": [1, 2], "topic": "where_9pm", "tiebreaker_clue": 1, "convicts": 1},
            ),
            False,
        ),
    ]

    print("=" * 60)
    print("VALIDATOR SELF-TEST")
    print("=" * 60)
    all_ok = True
    for name, case, should_pass in suite:
        fails = validate(case)
        passed = len(fails) == 0
        ok = passed == should_pass
        all_ok &= ok
        print(f"\n[{'OK' if ok else 'XX'}] {name}")
        print(
            f"     validator: {'PASS' if passed else 'FAIL'} (expected {'PASS' if should_pass else 'FAIL'})"
        )
        for f in fails:
            print(f"       - {f}")
    print("\n" + "=" * 60)
    print("TRUSTWORTHY" if all_ok else "BUG — DO NOT TRUST PASS RATES")
    print("=" * 60)
