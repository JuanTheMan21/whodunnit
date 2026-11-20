"""Pure unit tests — no server, no network, no API key.

These are what CI runs (`pytest -m "not integration"`). Everything here must stay
importable with only pydantic installed; the heavy runtime stack (chromadb,
sentence-transformers, langchain) is deliberately not a CI dependency.
"""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

import pytest
from pydantic import ValidationError

from game.models import Case, Clue, GameSession, Murder, Suspect, Victim

# Fields marked "SERVER ONLY" in game/models.py. Pinned here so that renaming one
# without updating the response projections in main.py fails loudly.
SUSPECT_SECRETS = frozenset(
    {"true_timeline", "cover_story", "alibi", "alibi_witness_id", "cover_story_hole"}
)


def _suspect(suspect_id: int) -> Suspect:
    return Suspect(
        id=suspect_id,
        name=f"Suspect {suspect_id}",
        age=40,
        occupation="butler",
        relationship_to_victim="employee",
        personality_words=["terse", "watchful"],
        secret="owes money",
        true_timeline="in the cellar at 9pm",
        cover_story="in the library at 9pm",
        alibi="reading",
        alibi_witness_id=0,
        cover_story_hole="the library was locked",
    )


def _case(killer_id: int = 1, suspect_count: int = 2) -> Case:
    return Case(
        victim=Victim(
            name="Eleanor Voss",
            age=61,
            occupation="collector",
            personality="imperious",
            secret="forged a will",
        ),
        murder=Murder(method="poison", room="study", time="21:00", motive="inheritance"),
        killer_id=killer_id,
        suspects=[_suspect(i) for i in range(1, suspect_count + 1)],
        clues=[
            Clue(
                id=1,
                room="study",
                description="a torn glove",
                points_to_suspect_id=1,
                is_red_herring=False,
            )
        ],
    )


class TestCaseModel:
    def test_valid_case_round_trips(self):
        case = _case()
        assert Case(**case.model_dump()) == case

    def test_case_rejects_missing_killer(self):
        payload = _case().model_dump()
        del payload["killer_id"]
        with pytest.raises(ValidationError):
            Case(**payload)

    def test_suspect_rejects_non_integer_id(self):
        payload = _suspect(1).model_dump()
        payload["id"] = "not-a-number"
        with pytest.raises(ValidationError):
            Suspect(**payload)


class TestServerOnlyFields:
    """These must never reach the client before /accuse succeeds."""

    def test_suspect_secret_fields_exist(self):
        assert set(Suspect.model_fields) >= SUSPECT_SECRETS

    def test_new_game_projection_leaks_nothing(self):
        """Mirrors the suspect projection built in main.py's /new-game."""
        case = _case()
        projection = [
            {
                "id": s.id,
                "name": s.name,
                "occupation": s.occupation,
                "relationship_to_victim": s.relationship_to_victim,
            }
            for s in case.suspects
        ]
        leaked = SUSPECT_SECRETS & {k for row in projection for k in row}
        assert not leaked, f"server-only fields in /new-game response: {leaked}"
        assert all("killer_id" not in row for row in projection)


class TestGameSessionExpiry:
    def test_fresh_session_is_not_expired(self):
        session = GameSession(session_id="abc", case=_case())
        assert not session.is_expired()

    def test_session_expires_after_two_hours(self):
        session = GameSession(
            session_id="abc",
            case=_case(),
            created_at=datetime.now(UTC) - timedelta(hours=2, minutes=1),
        )
        assert session.is_expired()

    def test_naive_created_at_is_treated_as_utc(self):
        """created_at can arrive naive from deserialisation; is_expired must cope."""
        session = GameSession(
            session_id="abc",
            case=_case(),
            created_at=datetime.now(UTC).replace(tzinfo=None),
        )
        assert not session.is_expired()

    def test_defaults_match_the_prd(self):
        """These two numbers are Open Decisions OD-2 in docs/SPEC.md.

        The test pins the CURRENT values so that changing them is a deliberate,
        visible act rather than a silent drift. Update this test as part of T10,
        not before.
        """
        session = GameSession(session_id="abc", case=_case())
        assert session.credibility == 3
        assert session.cards_remaining == 20


class TestStressDeltas:
    """The stress table drives every suspect response.

    agents.nodes now only imports llm.client (stdlib + httpx), which CI does
    install, so this is a plain import — no runtime-stack skip needed.
    """

    @staticmethod
    def _calc():
        from agents.nodes import calculate_stress_delta

        return calculate_stress_delta

    @pytest.mark.parametrize(
        ("card", "killer_delta", "innocent_delta"),
        [("ALIBI", 15, 5), ("RELATIONSHIP", 10, 5), ("WHEREABOUTS", 20, 5), ("CONFRONT", 25, 5)],
    )
    def test_killer_is_stressed_more_than_innocent(self, card, killer_delta, innocent_delta):
        calc = self._calc()
        base = {"current_card_type": card, "current_clue": None}
        assert calc({**base, "is_killer": True})["stress_delta"] == killer_delta
        assert calc({**base, "is_killer": False})["stress_delta"] == innocent_delta

    def test_red_herring_confront_relieves_stress(self):
        """Confronting with a red herring must cost the player, not help them."""
        calc = self._calc()
        state = {"current_card_type": "CONFRONT", "current_clue": "red_herring", "is_killer": True}
        assert calc(state)["stress_delta"] == -10

    def test_unknown_card_type_is_inert(self):
        calc = self._calc()
        state = {"current_card_type": "BLUFF", "current_clue": None, "is_killer": True}
        assert calc(state)["stress_delta"] == 0
