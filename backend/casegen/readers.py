"""Who reads a case, best first. A free model can vanish overnight, so every reader has a backup that sat the same exam.

The two judges never share a model, so two different ones always read every case, and no reader is ever a writer.
How a model gets on this list: `python -m casegen.measure OUT.jsonl --part final --cases ... --model MODEL:free`.
"""

from __future__ import annotations

from casegen.writers import Writers

FIRST = ("particle-ai/particle-1:free", "recursive/flint-v1.1:free")
SECOND = ("nvidia/nemotron-3.5-super-vl:free", "z-ai/glm-5.3:free")
JUDGES = (FIRST, SECOND)
EDITOR = SECOND
PROOFREADER = FIRST
EARS = (SECOND[0], FIRST[0], SECOND[1])


def reader(models: tuple[str, ...]) -> Writers:
    """One client that asks the first of these models that is awake."""
    return Writers(models)
