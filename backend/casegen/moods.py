"""Words a blank may not use, and the moods and remarks dealt out so that two suspects never sound alike."""

from __future__ import annotations

# every murder happens at night, and a time of day in the title would contradict the watch
DAYTIME = ("dawn", "sunrise", "sunset", "morning", "noon", "afternoon", "midday", "daylight", "lunch", "breakfast")  # fmt: skip
DARK = ("torch", "candle", "lamp", "lantern", "flashlight", "chime", "bell", "clock")
CRIME = ("kill", "murder")
# What free models say when they have nothing to say. Each was in most of the first 28 cases.
STALE = ("nothing", "prove", "proof", "evidence", "nonsense", "going to tell")
OWNS_UP = ["blurts it all out in one breath", "tries to make it sound perfectly reasonable", "is almost relieved to say it",
           "is furious at being caught", "says it very quietly", "still boasts a little while saying it", "blames the weather, then stops",
           "asks who else knows, then tells it", "says it like a story about somebody else, then owns it", "laughs once, and then does not"]  # fmt: skip
SHRUGS = ["offers the detective a drink instead", "asks if the detective is new to this", "corrects the detective's grammar",
          "admires the detective's shoes and changes the subject", "says who really ought to be asked: the cat", "yawns",
          "is offended, and wants it written down", "compares this to a worse evening", "asks if there is a prize for trying",
          "says their mother would have asked it better", "starts to hum", "remembers something urgent to do",
          "pities the detective, warmly", "asks for it again, slower", "bets the detective a coin it is wrong",
          "says that is what the last detective thought"]  # fmt: skip
REMARKS = ["who is always complaining about the {w}", "what the {w} is really for in this place", "what the {w} cost, and who paid",
           "a superstition people here have about the {w}", "what the {w} is called behind its owner's back",
           "the last time the {w} got somebody into trouble", "why the {w} ought to be thrown away", "who polishes the {w}, and why",
           "what a visitor once mistook the {w} for"]  # fmt: skip
DARKNESS = [
    "what they walked into",
    "what they put their hand in by mistake",
    "blames the wiring",
    "that it suited them",
    "what they lost in it",
    "that they have paid good money for worse",
]
WHOLE_NIGHT = ("dark", "blackout", "lights", "power", "whole evening", "all evening")
NOT_TONIGHT = ("yesterday", "last night", "morning", "afternoon", "last week", "days ago")
SLEEP = ("asleep", "sleep", "slept", "nap", "doz", "snor", "bed", "pillow")
