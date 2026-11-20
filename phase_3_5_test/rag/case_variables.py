import random

SETTINGS = [
    # Classic mystery
    "a fog-shrouded English country manor cut off by a snowstorm",
    "a grand Victorian hotel on the eve of its permanent closure",
    "a sealed express train crossing the Alps overnight",
    "an exclusive gentlemen's club in Edwardian London",
    "a remote Scottish castle with no working phones",
    # Thriller
    "an offshore oil platform in the middle of the North Sea",
    "a private casino on international waters",
    "a billionaire's underground luxury bunker",
    "a maximum-security research facility on lockdown",
    "a dark money political fundraiser at a fortified estate",
    # Sci-fi
    "an isolated research station on the lunar surface",
    "a generation ship 40 years from Earth with no way back",
    "a terraforming colony on Mars, third year, morale collapsing",
    "a deep space mining platform orbiting Jupiter",
    "a high-security AI research lab aboard an orbital station",
    # Historical
    "a 1920s Chicago speakeasy on the night of a major deal",
    "a Venetian palazzo during Carnival, 1887",
    "a samurai lord's estate during a political succession crisis",
    "an ancient Roman senator's villa the night before the Senate vote",
    "a medieval monastery during a pilgrimage gone wrong",
    "a Wild West saloon the night before a land rights hearing",
    "a Prohibition-era jazz club with federal agents outside",
    # Exotic / Adventure
    "a luxury yacht anchored off the Amalfi Coast, no land in sight",
    "an Amazonian research outpost three days from civilisation",
    "an Antarctic scientific base in total whiteout — no evacuation possible",
    "a Himalayan monastery accessible only by rope bridge",
    "a private island resort whose ferry doesn't return for five days",
    # Modern
    "a tech startup's all-hands retreat at a remote mountain lodge",
    "an exclusive art auction at a shuttered museum after hours",
    "a high-stakes poker tournament locked down after a cheating accusation",
    "a fashion house's final collection show — the designer is found dead backstage",
    "a celebrity chef's invite-only tasting dinner with seven courses and one corpse",
    "a pharmaceutical conference at an isolated wellness retreat",
    "a reality TV production that just became very real",
]

VICTIM_TYPES = [
    # Power
    "a ruthless corporate CEO who knew which skeletons were in which closets",
    "a corrupt senator days before a key vote that would destroy several careers",
    "a feared crime boss who had been blackmailing everyone in the room for years",
    "an arms dealer with enemies in three different governments",
    "a professional blackmailer who had been bleeding the guests dry for a decade",
    # Culture & Fame
    "a celebrated novelist whose unpublished manuscript would ruin reputations",
    "a famous art collector whose entire collection turned out to be forged",
    "a disgraced conductor making a highly controversial comeback",
    "a retired intelligence officer writing an explosive tell-all memoir",
    "a charismatic cult leader whose followers were beginning to ask questions",
    "a food critic who had been destroying careers with a single sentence",
    "a documentary filmmaker who had hidden footage of something unforgivable",
    # Wealth & Family
    "an elderly patriarch who had just rewritten his will without telling anyone",
    "a tech billionaire whose company was built entirely on stolen code",
    "a real estate magnate who had demolished a community to build a vanity project",
    "a socialite who knew the true identity of someone dangerously powerful",
    # Genre-specific
    "a geneticist whose research had produced results that terrified even her",
    "a ship captain who had covered up the death of a crew member two years prior",
    "a colonial governor universally despised by everyone beneath him",
    "a war hero whose entire heroic backstory was fabricated",
    "a therapist who had been recording sessions and selling the transcripts",
    "a station commander who had been falsifying survival reports for months",
]

SUSPECT_FLAVOURS = [
    # Social class
    "old money aristocrats in quiet, polite panic about their reputation",
    "new money socialites with everything to prove and no moral guardrails",
    "working class staff who have been pushed past a reasonable limit",
    "ambitious social climbers who got this close and will not go back",
    # Emotional dynamics
    "estranged family members forced under the same roof for the first time in years",
    "former lovers, silent business partners, and one very bitter ex-friend",
    "old rivals reunited by circumstance and bad luck",
    "cult members whose absolute loyalty is fracturing in real time",
    "people who all know each other's secrets and have been pretending they don't",
    # Professional types
    "cold corporate professionals with seven-figure motives and zero remorse",
    "military veterans with buried trauma and older, unpaid debts",
    "academics whose entire careers hang on a single disputed discovery",
    "political operatives who have never once played by any rules",
    # Genre-specific
    "colonists on the edge of psychological collapse with nothing left to believe in",
    "criminals forced into proximity by a mutual enemy neither will name",
    "celebrities whose public image is one revelation away from total destruction",
    "a secret society whose internal loyalty has just been broken by the murder itself",
    "survivors of a previous tragedy, all with reason to keep it buried",
    "strangers who were all hired by the same anonymous client for unknown reasons",
]

GENRES = [
    "classic_whodunit",
    "noir",
    "gothic",
    "sci_fi",
    "historical",
    "psychological_thriller",
]

GENRE_WRITING_STYLE = {
    "classic_whodunit": "Write in the style of Agatha Christie — precise, observational, elegant. Every clue must feel fair in retrospect. The killer is someone the player suspects but keeps dismissing.",
    "noir": "Write in hardboiled noir — cynical, atmospheric, morally grey. The victim was no saint. The killer has a point. Nobody in this room is clean.",
    "gothic": "Write in gothic style — oppressive atmosphere, inherited secrets, crumbling institutions. Something has been rotting here long before tonight.",
    "sci_fi": "Write in science fiction thriller style — cold, clinical, technology as both weapon and evidence. Isolation and resource scarcity amplify every tension.",
    "historical": "Write in historical drama style — period-accurate social hierarchies, class tension, and political consequence drive every motive. The era matters.",
    "psychological_thriller": "Write in psychological thriller style — unreliable characters, suppressed trauma, obsessive motive. The killer's logic is internally consistent and deeply disturbing.",
}

# RAG queries by genre — broad enough to retrieve useful chunks
# Never query by specific setting/victim — the corpus won't match those
GENRE_RAG_QUERY = {
    "classic_whodunit": "murder mystery suspects hidden clues investigation killer revealed",
    "noir": "crime murder dark suspects hidden motives criminal investigation",
    "gothic": "death mystery dark secrets suspects sinister revelation",
    "sci_fi": "murder isolated suspects investigation hidden killer confined space",
    "historical": "period murder mystery suspects investigation social class killer",
    "psychological_thriller": "murder suspects psychological manipulation hidden motive obsession killer",
}


def build_case_context() -> dict:
    genre = random.choice(GENRES)
    setting = random.choice(SETTINGS)
    victim_type = random.choice(VICTIM_TYPES)
    suspect_flavour = random.choice(SUSPECT_FLAVOURS)

    return {
        "genre": genre,
        "setting": setting,
        "victim_type": victim_type,
        "suspect_flavour": suspect_flavour,
        "writing_style": GENRE_WRITING_STYLE[genre],
        "rag_query": GENRE_RAG_QUERY[genre],
    }
