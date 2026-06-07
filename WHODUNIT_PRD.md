# WHODUNIT — Product Requirements Document
**AI-Powered Murder Mystery Game**
Version 2.0 | 2026

---

## 1. Vision

A browser-based, mobile-friendly murder mystery game where every session is a fresh case. Five AI suspect agents, each with a hidden truth and a cover story. The player interrogates using a card-based system — no typing, fully controlled inputs. Catch contradictions, manage your card hand, read stress levels, and accuse the right killer within 25 minutes.

Shareable via URL. Installable as a PWA on iPhone and Android. Fully free to build and host.

---

## 2. The Elevator Pitch

> You're the detective. Five suspects. One killer. You have a hand of question cards and 25 minutes. Play cards on suspects, watch their stress rise, catch them in contradictions, and make your accusation. Every game is a different murder, different killer, different lies.

---

## 3. Core Design Principles

1. **Player chooses. AI generates consequences.** Never ask the player to type freeform. Give them cards, they pick targets. The AI generates what happens next.
2. **Controlled inputs, dynamic outputs.** The card types are fixed. The responses are fully AI-generated within tight constraints.
3. **AI imperfection is a feature.** Suspects deflect, get defensive, change the subject. That feels like real lying — not a bug.
4. **Simple enough to finish.** V1 has minimal rules. Specials and advanced mechanics come in V2 after the core loop is confirmed fun.
5. **25 minutes or less.** A complete game fits a commute.

---

## 4. Game Design

### 4.1 Session Overview

```
New Game
   ↓
Case briefing (victim, setting, suspects introduced)
   ↓
Player gets card hand
   ↓
Choose suspect → play card → AI generates response
   ↓
Search rooms for evidence (costs a card)
   ↓
Confront suspects with found evidence
   ↓
Build case on case board
   ↓
Accuse when ready
   ↓
Win / Lose reveal
```

### 4.2 The Card System

The player never types a question. They play cards from their hand onto suspects.

**Standard Cards (draw 5 per round from a deck of 20):**

| Card | What it asks | Effect on killer | Effect on innocent |
|---|---|---|---|
| ALIBI | "Where were you between [time]?" | Stress +15 (must lie) | Stress +5 |
| RELATIONSHIP | "How well did you know the victim?" | Stress +10 | Stress +5 |
| WHEREABOUTS | "Were you near [specific room] that evening?" | Stress +20 if near murder room | Stress +5 |
| CONFRONT | Player picks a clue → "Explain this" | Stress +25 (real clue) / Stress -10 (red herring) | Stress +5 |
| SEARCH | Search a room for evidence | — | — |

**Special Cards (one each, V1):**

| Card | Effect |
|---|---|
| PRESSURE | If suspect stress > 60: they slip and reveal an anchored fact. If stress < 60: they laugh it off, card wasted. |
| BLUFF | "We have a witness." If stress > 50: suspect panics. If stress < 50: they call the bluff — player loses 1 credibility point. |

**V1 Rules (keep it simple):**
- 20 cards in the deck = 20 actions total
- Deck is a mix of the 5 standard types, drawn randomly
- 2 special cards held separately, played anytime
- Accusation is free (doesn't cost a card)
- 3 credibility losses = game over, case thrown out

**V2 additions (after core loop is confirmed fun):**
- Immunity offer card
- Witness interview mechanic
- Cross-examination (play a card on two suspects simultaneously)

### 4.3 Stress Meter

Each suspect has a hidden stress value (0–100). The player sees a visual indicator only:

```
0-30:   CALM        (green)  — relaxed, cooperative
31-60:  TENSE       (amber)  — guarded, short answers
61-85:  CRACKING    (orange) — defensive, slipping up
86-100: BREAKING    (red)    — on the edge, almost confessing
```

- Stress accumulates across the session (persistent per suspect)
- Confronting with a red herring DROPS stress (they relax, get cocky)
- Playing PRESSURE below 60 wastes the card
- Stress is tracked in LangGraph state — never recalculated, never reset

### 4.4 Contradiction Detection

Every suspect response is validated against their full conversation history before being shown to the player. If a contradiction is detected:

- Frontend flashes red
- Contradiction card added to case board
- Suspect stress +15 automatically
- Suspect's next response reflects that they know they slipped

Contradictions are the primary mechanic for identifying the killer. Innocent suspects have consistent stories. The killer's cover story has deliberate holes that emerge under the right card sequence.

### 4.5 Win / Lose Conditions

**Win:** Accuse the correct suspect. Killer confesses in a cinematic reveal. Score calculated.

**Lose — Wrong accusation:** Suspect produces an airtight alibi. Player loses 1 credibility point. Game continues but is now harder — that suspect's stress resets to 0 (they know you're off track).

**Lose — 3 credibility losses:** Case thrown out. Game over. True killer revealed.

**Lose — Deck exhausted with no accusation:** Time's up. True killer revealed.

### 4.6 Scoring

```
Base score:               1000 pts
Cards remaining (×50):    0-950 pts
Wrong accusations (×-200): 0 to -600 pts
Contradictions caught:    +150 pts each
Time bonus (<15 min):     +300 pts

Daily leaderboard resets at midnight.
Same case for all players that day (Wordle-style).
```

---

## 5. Story Generation

### 5.1 How a Case is Generated

One LLM call at game start generates the entire case as structured JSON:

```python
case = {
  "victim": {
    "name": str,
    "age": int,
    "occupation": str,
    "personality": str,
    "secret": str          # unrelated to murder, adds texture
  },
  "murder": {
    "method": str,
    "room": str,
    "time": str,
    "motive": str
  },
  "killer_id": int,        # 1-5, NEVER sent to frontend
  "suspects": [
    {
      "id": int,
      "name": str,
      "age": int,
      "occupation": str,
      "relationship_to_victim": str,
      "personality_words": [str, str, str],
      "secret": str,             # unrelated to murder
      "true_timeline": str,      # NEVER sent to frontend
      "cover_story": str,
      "alibi": str,
      "alibi_witness_id": int,   # another suspect's ID
      "cover_story_hole": str    # the deliberate weak point
    }
  ],
  "clues": [
    {
      "id": int,
      "room": str,
      "description": str,
      "points_to_suspect_id": int,
      "is_red_herring": bool
    }
  ]
}
```

### 5.2 Anchored Facts

The generated JSON is the **source of truth**. It never changes. It lives in LangGraph state for the entire session.

When a suspect responds to a card, the LLM prompt contains:
- This suspect's anchored facts (true_timeline, cover_story, alibi, secret)
- Every previous response this suspect has given this session
- The card type being played
- What clue the player is confronting with (if CONFRONT card)

The LLM generates **wording and tone**, not facts. The facts are already determined.

### 5.3 Validation Node

Before any suspect response reaches the frontend, a LangGraph validation node checks it against the anchored facts. If a factual contradiction is found, the response is regenerated with an explicit correction instruction. The player never sees failed generations.

### 5.4 RAG — Gutenberg Mystery Corpus

Classic murder mystery setups from public domain literature are embedded in ChromaDB and used as **generation inspiration**, not direct content.

**Source texts:**
- Arthur Conan Doyle — Sherlock Holmes stories
- Wilkie Collins — The Moonstone
- G.K. Chesterton — Father Brown stories
- R. Austin Freeman — Dr. Thorndyke stories
- Anna Katharine Green — detective fiction

**How it works:**

At game start, before case generation:
1. A seed query ("country house murder, wealthy victim, household suspects") retrieves 3 similar classic mystery setups from ChromaDB
2. These are injected into the case generation prompt as style inspiration
3. The LLM generates a fresh, original case in that tradition

This makes generated cases feel grounded in real mystery writing — specific, atmospheric, with believable motives — rather than generic AI output.

**Corpus preparation (one-time setup, not per game):**
- Download Gutenberg texts as plain .txt
- Extract mystery setup sections (setting, victim, suspects, motive reveal)
- Chunk at 400 tokens with 50-token overlap
- Embed with sentence-transformers (all-MiniLM-L6-v2)
- Store in persistent ChromaDB collection

---

## 6. Architecture

```
┌─────────────────────────────────────────────────────┐
│                  React PWA Frontend                  │
│                                                      │
│  Case Briefing  │  Suspect Grid  │  Interrogation   │
│  Card Hand      │  Case Board    │  Evidence Room   │
│  Stress Meters  │  Score / Win   │  Room View       │
│                                                      │
│  Pollinations.ai (suspect portraits)                 │
│  Web Speech API (suspect TTS)                        │
│  ElevenLabs (briefing + reveal TTS only)             │
│  Howler.js (ambient audio)                           │
│  Framer Motion (transitions, animations)             │
└─────────────────────┬───────────────────────────────┘
                      │  WebSocket + REST
                      │  (HTTPS in production)
┌─────────────────────▼───────────────────────────────┐
│                   FastAPI Backend                    │
│                                                      │
│  POST  /new-game                                     │
│  WS    /interrogate/{session_id}/{suspect_id}        │
│  POST  /play-card                                    │
│  POST  /search-room                                  │
│  POST  /accuse                                       │
│  GET   /game-state/{session_id}                      │
│  GET   /leaderboard/{date}                           │
│                                                      │
│  BackgroundTasks: RAG ingestion on new-game          │
└──────────┬────────────────────┬─────────────────────┘
           │                    │
┌──────────▼──────────┐ ┌──────▼────────────────────┐
│   Suspect Agents    │ │    Evidence RAG Pipeline   │
│   LangGraph         │ │                            │
│                     │ │  ChromaDB (two collections)│
│  Per suspect graph: │ │  ├── mystery_corpus        │
│  - receive_card     │ │  │   (persistent, Gutenberg)│
│  - check_clue       │ │  └── case_documents        │
│  - update_stress    │ │      (per session)         │
│  - decide_strategy  │ │                            │
│  - generate_response│ │  sentence-transformers     │
│  - validate_anchors │ │  (local, CPU, free)        │
│  - check_contradict │ │                            │
│  - stream_response  │ │  LangChain retriever       │
└──────────┬──────────┘ └────────────────────────────┘
           │
┌──────────▼──────────┐
│    MCP Server       │
│    (filesystem)     │
│                     │
│  write_case_file    │
│  read_case_file     │
│  list_case_files    │
│                     │
│  Writes per session:│
│  - victim_diary.txt │
│  - ransom_note.txt  │
│  - police_notes.txt │
│  - witness_stmt.txt │
│  - forged_doc.txt   │
└─────────────────────┘
```

---

## 7. LangGraph Suspect Agent

### 7.1 State Schema

```python
class SuspectState(TypedDict):
    # Identity (set at game start, never changes)
    suspect_id: str
    name: str
    personality_words: list[str]
    true_timeline: str          # server only, never sent to client
    cover_story: str
    cover_story_hole: str       # the deliberate weak point
    alibi: str
    secret: str                 # unrelated to murder
    is_killer: bool             # server only, never sent to client

    # Session state (evolves each turn)
    stress_level: int           # 0-100
    conversation_history: list[dict]
    lies_told: list[str]
    clues_player_has_revealed: list[str]
    contradictions_caught: int
    current_card_type: str
    current_clue: str | None    # populated if CONFRONT card

    # Output
    current_response: str
    contradiction_detected: bool
    stress_delta: int
```

### 7.2 Graph Nodes

```
receive_card
     ↓
evaluate_card_type          ← what kind of pressure is this?
     ↓
check_clue_validity         ← if CONFRONT: is this clue real or red herring?
     ↓
calculate_stress_delta      ← how much does stress move?
     ↓
decide_response_strategy    ← lie / deflect / partial truth / crack
     ↓                         (based on stress level + is_killer + card type)
generate_response           ← Groq LLM call with full context
     ↓
validate_against_anchors    ← does response contradict any anchored fact?
     ↓                         if yes: regenerate with correction instruction
check_contradiction         ← does response contradict conversation_history?
     ↓
update_state                ← update stress, lies_told, conversation_history
     ↓
stream_response             ← token by token to frontend via WebSocket
```

### 7.3 Response Strategy Logic

```python
def decide_strategy(state: SuspectState) -> str:
    if state.is_killer:
        if state.stress_level > 85:
            return "near_breaking"    # vague, almost slips
        elif state.stress_level > 60:
            return "defensive"        # deflects, gets angry
        else:
            return "composed_lying"   # smooth, confident cover story
    else:
        if state.stress_level > 70:
            return "frustrated"       # annoyed at being suspected
        else:
            return "cooperative"      # answers normally, nothing to hide
```

---

## 8. FastAPI Backend

### 8.1 Endpoints

```
POST /new-game
  Body: {}
  Response: {
    session_id: str,
    daily_case_id: str,        # same for everyone on this date
    victim: { name, occupation, bio, portrait_prompt },
    setting: str,
    suspects: [{ id, name, occupation, relationship, portrait_url }],
    rooms: [{ id, name, clue_count }],
    card_deck: [str],          # shuffled list of 20 card types
    special_cards: [str]
  }
  Does:
    - Generates case JSON via Groq
    - Assigns killer (server-side only)
    - Spawns BackgroundTask: MCP writes case files + RAG ingestion
    - Returns immediately (frontend shows briefing while RAG loads)

WS /interrogate/{session_id}/{suspect_id}
  Receives: { card_type: str, clue_id: str | null }
  Streams: response tokens
  Final message: {
    done: true,
    stress_level: int,
    stress_tier: str,
    contradiction_detected: bool,
    contradiction_text: str | null,
    cards_remaining: int
  }

POST /search-room
  Body: { session_id: str, room_id: str }
  Response: { clues: [{ id, description, is_red_herring }] }
  Note: is_red_herring NOT included in response — player must judge

POST /accuse
  Body: { session_id: str, suspect_id: str }
  Response: {
    correct: bool,
    reveal_text: str,
    score: int | null,
    credibility_remaining: int
  }

GET /game-state/{session_id}
  Response: full game state snapshot (for reconnects / PWA background)

GET /leaderboard/{date}
  Response: [{ rank, initials, score, time_taken, cards_used }]
```

### 8.2 Session Management

In-memory Python dict. No database needed. Sessions expire after 2 hours.

```python
sessions: dict[str, GameSession] = {}
```

Each session holds: full case JSON (with killer), all suspect LangGraph states, card deck state, clues found, credibility points, accusation history.

### 8.3 Daily Case Logic

```python
import hashlib
from datetime import date

def get_daily_seed() -> str:
    today = date.today().isoformat()
    return hashlib.md5(today.encode()).hexdigest()
```

Same seed = same case generation prompt = same case for everyone that day. Leaderboard is fair.

---

## 9. Frontend

### 9.1 PWA Setup

React app with manifest.json and service worker. Installable on iPhone and Android from the browser.

```json
// manifest.json
{
  "name": "WHODUNIT",
  "short_name": "WHODUNIT",
  "display": "standalone",
  "background_color": "#0a0a0a",
  "theme_color": "#0a0a0a",
  "icons": [{ "src": "/icon-512.png", "sizes": "512x512" }]
}
```

iPhone install flow: Safari → Share → Add to Home Screen → fullscreen app experience.

### 9.2 Views

```
Landing
  → Title, "New Game" button, ambient music starts on interaction
  → Brief flavour text, today's case number

Case Briefing
  → Victim portrait (Pollinations), name, occupation, how they died
  → Setting description
  → 5 suspect cards (portraits, names, roles)
  → "Begin Investigation" button
  → ElevenLabs TTS reads the briefing (one narration, cached)

Suspect Grid (main hub)
  → 5 suspect cards with stress tier indicator
  → Card hand displayed at bottom (5 cards)
  → Special cards in corner
  → Timer
  → Rooms button → opens room selector
  → Case board button → opens evidence overlay

Interrogation View
  → Suspect portrait (large), name, stress meter
  → Last 3 exchanges shown as dialogue
  → "Play a card" → card selector slides up
  → After card played: streaming response with typewriter effect
  → Contradiction flash if detected (red overlay, sound)
  → Web Speech API speaks the response

Room View
  → Room illustration (CSS/SVG, no images)
  → Discoverable clue items (tap to reveal)
  → Uses SEARCH card from hand

Evidence Room
  → All found clues as physical cards
  → Tap a clue → option to add to CONFRONT card target

Case Board
  → All found clues
  → Caught contradictions per suspect
  → Suspect notes (pre-written deductions, not player typed)
  → ACCUSE button

Win / Lose Screen
  → ElevenLabs TTS narrates the reveal
  → Full killer timeline revealed
  → Score breakdown
  → Leaderboard position
  → Share score button (generates image card)
```

### 9.3 Key React Architecture

```
App
├── GameContext (global state — session, card hand, suspects, clues)
├── hooks/
│   ├── useInterrogation.js   (WebSocket lifecycle, streaming)
│   ├── useGameState.js       (session management, card logic)
│   ├── useAudio.js           (Howler.js wrapper)
│   └── useTTS.js             (Web Speech API + ElevenLabs toggle)
├── components/
│   ├── SuspectGrid.jsx
│   ├── InterrogationView.jsx
│   ├── CardHand.jsx
│   ├── StressMeter.jsx
│   ├── RoomView.jsx
│   ├── CaseBoard.jsx
│   ├── EvidenceRoom.jsx
│   └── RevealScreen.jsx
└── pages/
    ├── Landing.jsx
    ├── Briefing.jsx
    ├── Game.jsx
    └── Results.jsx
```

### 9.4 Suspect Portraits

Generated once at game start via Pollinations.ai. No API key, no signup.

```javascript
const getPortraitUrl = (suspect) => {
  const prompt = encodeURIComponent(
    `Portrait of ${suspect.name}, ${suspect.occupation}, 
     ${suspect.personality_words.join(', ')}, 
     1920s English manor, oil painting style, 
     dramatic lighting, dark background`
  )
  return `https://image.pollinations.ai/prompt/${prompt}?width=400&height=500`
}
```

Generate all 5 on `/new-game` response. Cache in React state. Never regenerate mid-session.

### 9.5 Audio Design

**Howler.js — ambient layers (royalty-free from freesound.org):**
- Base layer: low wind, distant thunder loop
- Interrogation layer: tense strings, heartbeat undertone
- Contradiction sting: sharp dissonant hit
- Card play: paper shuffle sound
- Accusation: dramatic swell

**Web Speech API — suspect voices:**
```javascript
const speakResponse = (text, suspectPersonality) => {
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.rate = suspectPersonality.includes('nervous') ? 1.1 : 0.85
  utterance.pitch = suspectPersonality.includes('cold') ? 0.7 : 1.0
  window.speechSynthesis.speak(utterance)
}
```

**ElevenLabs (10k chars/month free tier):**
- Game briefing narration (generated once per daily case, cached)
- Killer reveal monologue (generated on accusation)
- Nothing else

### 9.6 Visual Design

- Palette: near-black (#0a0a0a), deep burgundy (#3d0000), aged paper (#f5e6c8), gold (#c9a84c)
- Font: Crimson Pro (serif, atmospheric) for narrative text; Inter for UI
- Typewriter effect on all suspect dialogue (Framer Motion character-by-character)
- Vignette overlay on all screens
- Stress meter: animated liquid fill, colour shifts green → amber → orange → red
- Contradiction flash: full screen red pulse, 400ms, with sound sting
- Room transitions: fade through black with door creak sound

---

## 10. MCP Integration

### 10.1 What the MCP Server Does

Writes generated case documents to disk as .txt files per session. These files are then ingested by the RAG pipeline.

### 10.2 Tools Exposed

```python
@mcp_server.tool()
def write_case_file(session_id: str, filename: str, content: str) -> str:
    """Write a case document to disk"""

@mcp_server.tool()
def read_case_file(session_id: str, filename: str) -> str:
    """Read a case document back"""

@mcp_server.tool()
def list_case_files(session_id: str) -> list[str]:
    """List all case files for a session"""
```

### 10.3 Files Written Per Session

```
cases/{session_id}/
├── victim_diary.txt         # victim's diary entries, final week
├── ransom_note.txt          # threatening letter received by victim
├── police_initial_notes.txt # first officer's scene observations
├── witness_statement.txt    # statement from non-suspect witness
└── forged_document.txt      # will, contract, or letter (varies per case)
```

These are the documents the RAG evidence room searches. The killer's involvement is hinted at across multiple documents — no single document reveals everything.

### 10.4 Why MCP and Not Direct File Writes

You could call `open(file, 'w')` directly. The point is learning the protocol — how tools are declared, how the LLM calls them, how results are returned. This is transferable to any MCP integration (GitHub, Slack, databases). Build it properly here and you'll understand it for everything else.

---

## 11. RAG Pipeline

### 11.1 Two ChromaDB Collections

```python
# Collection 1: Persistent mystery corpus (set up once)
mystery_corpus = chroma_client.get_or_create_collection(
    name="mystery_corpus",
    embedding_function=SentenceTransformerEmbeddingFunction(
        model_name="all-MiniLM-L6-v2"
    )
)

# Collection 2: Per-session case documents (created on new-game)
case_documents = chroma_client.create_collection(
    name=f"case_{session_id}"
)
```

### 11.2 Corpus Setup (Run Once)

```
1. Download Gutenberg texts as .txt
2. Extract mystery setup sections
3. Chunk: size=400 tokens, overlap=50 tokens
4. Embed with all-MiniLM-L6-v2 (runs locally, free, no API)
5. Store in persistent ChromaDB (saved to disk, not in-memory)
```

### 11.3 Per-Session Pipeline

```
/new-game called
    → MCP writes 5 case files
    → BackgroundTask ingests them:
        chunk each file → embed → store in case_{session_id} collection
    → Frontend polls /game-state until rag_ready: true

/search-room called
    → Player's room selection → retrieve top-3 relevant chunks
    → Return as evidence clue cards with source document label
```

### 11.4 Key Learning Points to Internalise

- **Why chunk size matters:** Too large = noisy retrieval, too small = loses context. 400 tokens is a good starting point, experiment with it.
- **Why overlap matters:** Prevents cutting a sentence mid-thought at chunk boundaries.
- **Why local embeddings:** sentence-transformers runs on CPU, completely free, surprisingly fast. You don't need OpenAI embeddings.
- **Cosine similarity:** The retriever ranks chunks by cosine similarity to the query embedding. Understand what this means geometrically before using it as a black box.

---

## 12. Deployment

### 12.1 Stack

| Layer | Platform | Free tier |
|---|---|---|
| Frontend | Vercel | Yes — unlimited static deploys |
| Backend | Render | Yes — 750 hrs/month (enough) |
| ChromaDB | Persistent volume on Render | Yes |
| Case files | Ephemeral disk on Render | Yes |

### 12.2 Environment Variables

```
# Backend (.env)
GROQ_API_KEY=
ELEVENLABS_API_KEY=
ENVIRONMENT=production
CORS_ORIGINS=https://your-app.vercel.app

# Frontend (.env)
VITE_API_URL=https://your-backend.onrender.com
VITE_WS_URL=wss://your-backend.onrender.com
```

### 12.3 PWA to App Store (later, optional)

When the game has traction and you want App Store / Play Store distribution:

1. Install Capacitor: `npm install @capacitor/core @capacitor/cli`
2. `npx cap init` → `npx cap add ios` → `npx cap add android`
3. Your existing React code wraps into a native shell
4. Submit to stores

No rewrite. No React Native. The PWA you already built becomes the app.

---

## 13. Project Structure

```
whodunit/
├── backend/
│   ├── main.py                    # FastAPI app, all routes
│   ├── game/
│   │   ├── generator.py           # LLM case generation
│   │   ├── session.py             # In-memory session store
│   │   ├── daily.py               # Daily seed / case logic
│   │   └── models.py              # Pydantic schemas
│   ├── agents/
│   │   ├── suspect_graph.py       # LangGraph suspect agent
│   │   ├── nodes.py               # Each graph node as a function
│   │   └── contradiction.py       # Contradiction detection logic
│   ├── rag/
│   │   ├── corpus_setup.py        # One-time Gutenberg corpus ingestion
│   │   ├── pipeline.py            # Per-session ChromaDB setup
│   │   └── retriever.py           # LangChain retriever + search
│   ├── mcp_server/
│   │   └── filesystem.py          # MCP server with case file tools
│   ├── scoring/
│   │   └── leaderboard.py         # Score calculation, daily leaderboard
│   ├── .env
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   │   ├── manifest.json          # PWA manifest
│   │   ├── sw.js                  # Service worker
│   │   └── icon-512.png
│   ├── src/
│   │   ├── components/
│   │   │   ├── SuspectGrid.jsx
│   │   │   ├── InterrogationView.jsx
│   │   │   ├── CardHand.jsx
│   │   │   ├── StressMeter.jsx
│   │   │   ├── RoomView.jsx
│   │   │   ├── CaseBoard.jsx
│   │   │   ├── EvidenceRoom.jsx
│   │   │   └── RevealScreen.jsx
│   │   ├── hooks/
│   │   │   ├── useInterrogation.js
│   │   │   ├── useGameState.js
│   │   │   ├── useAudio.js
│   │   │   └── useTTS.js
│   │   ├── context/
│   │   │   └── GameContext.jsx
│   │   ├── pages/
│   │   │   ├── Landing.jsx
│   │   │   ├── Briefing.jsx
│   │   │   ├── Game.jsx
│   │   │   └── Results.jsx
│   │   ├── utils/
│   │   │   ├── portraits.js       # Pollinations URL builder
│   │   │   └── websocket.js       # WS connection manager
│   │   └── App.jsx
│   ├── package.json
│   └── vite.config.js
│
├── corpus/                        # Gutenberg source texts (one-time setup)
│   └── *.txt
│
└── cases/                         # MCP writes here at runtime
    └── {session_id}/
```

---

## 14. Build Phases

### Phase 1 — Single suspect, core loop (Week 1–2)
**Goal:** One suspect agent works end-to-end. One card type. No UI.

Tasks:
- FastAPI project structure + virtual environment
- Groq API connection verified
- LangGraph suspect graph: 3 nodes only (receive_card, generate_response, stream)
- ALIBI card type only
- Basic React: one suspect, one card button, streaming response displayed
- WebSocket working

**Checkpoint:** Play ALIBI card on a suspect, get a streamed response that stays consistent across the conversation.

**You learn:** LangGraph StateGraph, nodes, edges, FastAPI WebSocket, Groq API, React useEffect for WebSocket.

---

### Phase 2 — Full game logic (Week 2–3)
**Goal:** Complete playable game, all suspects, win/lose condition, no polish.

Tasks:
- All 5 LangGraph nodes implemented (including validate_anchors, check_contradiction)
- All 5 card types + 2 specials
- Stress meter logic in LangGraph state
- Case generation via Groq (full JSON output)
- Killer assignment (server-side)
- All 5 suspects with unique anchored facts
- Accusation endpoint + win/lose
- Card deck management in session state
- Contradiction detection and flagging

**Checkpoint:** Full game is playable soup-to-nuts. Ugly but functional. Your friend can play it.

**You learn:** Multi-node LangGraph, conditional edges, session management, Pydantic schemas, game state design.

---

### Phase 3 — MCP + RAG (Week 3–4)
**Goal:** Evidence room works. MCP server wired up. Gutenberg corpus ingested.

Tasks:
- MCP filesystem server (Python MCP SDK)
- Case document generation + MCP write on new-game
- Gutenberg corpus download + one-time ingestion script
- ChromaDB setup (two collections: corpus + per-session)
- sentence-transformers local embeddings
- LangChain retriever
- /search-room endpoint returns real document chunks
- Evidence room basic UI (clue cards from RAG results)

**Checkpoint:** Player searches a room and gets relevant document excerpts. RAG-retrieved clue matches the case's actual documents.

**You learn:** MCP protocol, ChromaDB, vector embeddings, LangChain retriever, async background tasks in FastAPI.

---

### Phase 4 — React UI (Week 4–5)
**Goal:** Feels immersive and complete.

Tasks:
- Full component tree (all views listed in section 9.2)
- GameContext + all custom hooks
- Framer Motion transitions (room changes, card plays, contradiction flash)
- Howler.js ambient audio layers
- Web Speech API for suspect voices
- Pollinations.ai portrait generation on briefing load
- ElevenLabs for briefing narration + reveal
- Stress meter visual (animated, colour-shifting)
- Mobile layout (test on real iPhone/Android)
- PWA manifest + service worker

**Checkpoint:** Game looks and feels like a real product. Audio, animations, portraits all working.

**You learn:** Framer Motion, Howler.js, Web Speech API, PWA setup, responsive mobile layout, custom React hooks.

---

### Phase 5 — Leaderboard + Deploy (Week 5–6)
**Goal:** Live URL. Friends can play. Leaderboard works.

Tasks:
- Daily case seed logic
- Score calculation
- In-memory leaderboard (resets daily, no DB needed)
- Score share card (canvas-generated image for social sharing)
- CORS configuration
- Environment variables
- Vercel deploy (frontend)
- Render deploy (backend + ChromaDB volume)
- README: how to play, how to run locally

**Checkpoint:** Share the URL with a friend who has never seen the game. They can play a full session without explanation.

**You learn:** Full-stack deployment, environment config, CORS, production vs dev, leaderboard design.

---

## 15. Learning Goals — The Real Ones

This is a learning project. The game is the vehicle. Here is what you should be able to explain out loud after each phase, without looking at the code:

| Concept | You can explain... |
|---|---|
| LangGraph StateGraph | Why you use a graph instead of a chain; what nodes and edges are; how state flows |
| LangGraph conditional edges | How the response strategy node routes to different generation strategies |
| RAG pipeline | Why you chunk, why overlap matters, what cosine similarity is doing, why local embeddings are enough |
| ChromaDB | What a collection is, how you query it, why in-memory vs persistent matters |
| FastAPI WebSockets | How the WS lifecycle works, why streaming feels faster, how to handle disconnects |
| MCP | What the protocol is, how tools are declared and called, why it's better than direct file I/O |
| Groq / LLM APIs | What a system prompt is doing, how to constrain output with JSON mode, what temperature controls |
| React custom hooks | Why you extract WebSocket logic into useInterrogation, what the hook lifecycle is |
| PWA | What manifest.json does, what a service worker is, how install-to-home-screen works |

---

## 16. What NOT to Ask Claude to Build for You

Use Claude for: debugging, understanding error messages, explaining why something doesn't work, reviewing your approach, getting unstuck on syntax.

Do NOT use Claude to write:
- Your LangGraph graph nodes — write each node yourself, understand what it does
- Your RAG pipeline — implement chunking and retrieval before using abstractions
- Your session state design — think through what needs to be stored and why
- Your WebSocket hook — write the lifecycle management yourself
- Your case generation prompt — iterate on it yourself, feel the difference

The test: if you can't explain a piece of code to a friend without reading it, you haven't learned it yet.

---

## 17. Resources

| Topic | Resource |
|---|---|
| LangGraph | docs.langchain.com/langgraph — read Low-Level Concepts page before writing any agent code |
| LangGraph course | LangChain Academy (free) — "Introduction to LangGraph" |
| FastAPI | fastapi.tiangolo.com — best docs in the Python ecosystem |
| RAG fundamentals | DeepLearning.AI "Building RAG Systems" (free short course) |
| React | react.dev official docs — hooks section especially |
| MCP | modelcontextprotocol.io — read the Core Architecture page |
| ChromaDB | docs.trychroma.com |
| Groq | console.groq.com — free tier, no card needed |
| Framer Motion | framer.com/motion/introduction |
| Howler.js | howlerjs.com |
| Pollinations.ai | pollinations.ai — no signup, just the URL pattern |
| Free audio | freesound.org (CC licensed, attribution required) |
| Gutenberg texts | gutenberg.org — search by author name |

---

## 18. First Steps (Do These Before Anything Else)

1. Get Groq API key at console.groq.com — free, no card
2. Create project folder structure as shown in section 13
3. Set up Python virtual environment, install: `fastapi uvicorn langgraph langchain-groq python-dotenv`
4. Create `backend/.env` with your Groq key
5. Write a 10-line test script that calls Groq and prints a response — verify it works
6. Read the LangGraph Low-Level Concepts page (modelcontextprotocol.io/langgraph/concepts/low_level)
7. Come back and start Phase 1

Do not skip step 6. Understanding what a StateGraph is before writing one saves hours.

---

*Build Phase 1 before touching Phase 2. A working ugly game is worth more than a half-built beautiful one.*
