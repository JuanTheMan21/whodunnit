"""The models that may write a case, best first. When one is busy or offline the next takes over, so a night is not lost.

None of them may ever be a judge: nobody marks their own work. A backup needs no trust, because every line still has to
pass the form, the fairness checker and four readers.
"""

from __future__ import annotations

import logging
import time

from casegen.write_case import use_model
from llm.client import LLMClient, LLMError, Usage

WRITERS = (
    "prime-intellect/intellect-4:free",
    "nvidia/nemotron-3-ultra-550b-a55b:free",
)
REST = 900  # seconds a busy model is left alone, instead of waiting for it again on every line
BUSY: dict[
    str, float
] = {}  # model -> when to try it first again; kept between one repair and the next
log = logging.getLogger(__name__)


class Writers:
    """Answers like one client. `wrote` counts what each model really wrote, so a report can say who did."""

    def __init__(
        self, models: tuple[str, ...] = WRITERS, clients: list[LLMClient] | None = None
    ) -> None:
        self.models, self.clients, self.wrote = models, clients or [], dict.fromkeys(models, 0)
        self.back = {} if clients else BUSY
        if not clients:
            for m in models:
                use_model(m)
                self.clients.append(LLMClient(timeout_s=400, max_retries=6, max_backoff_s=45))

    def second_pen(self, prompt: str | list[dict[str, str]]) -> str:
        """Ask somebody else first: whoever got a line wrong twice will get it wrong again."""
        return self.complete(prompt, self.models[0])

    def complete(self, prompt: str | list[dict[str, str]], last: str = "") -> str:
        why, now = {}, time.monotonic()
        # the ones that were busy a moment ago are asked last, never dropped
        order = sorted(
            zip(self.models, self.clients, strict=True),
            key=lambda x: (self.back.get(x[0], 0) > now, x[0] == last),
        )
        for model, client in order:
            try:
                said = client.complete(prompt)
            except LLMError as exc:
                why[model] = str(exc)[:120]
                self.back[model] = time.monotonic() + REST
                log.warning("%s is out: %s", model, why[model])
                continue
            self.wrote[model] += 1
            return said
        raise LLMError(f"no writer is free: {why}")

    @property
    def usage(self) -> Usage:
        total = Usage()
        for c in self.clients:
            total.completion_tokens += c.usage.completion_tokens
            total.prompt_tokens += c.usage.prompt_tokens
            total.requests += c.usage.requests
            total.failures += c.usage.failures
        return total
