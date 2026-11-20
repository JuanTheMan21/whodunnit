from pathlib import Path

from chromadb import PersistentClient
from chromadb.utils.embedding_functions import SentenceTransformerEmbeddingFunction

CORPUS_DIR = Path(__file__).parent.parent.parent / "corpus"
CHROMA_DIR = Path(__file__).parent.parent.parent / "chroma_db"
COLLECTION_NAME = "mystery_corpus"
CHUNK_SIZE = 250
OVERLAP = 10


def chunk_text(text: str, chunk_size: int = CHUNK_SIZE, overlap: int = OVERLAP) -> list[str]:
    words = text.split()
    chunks = []
    step = chunk_size - overlap
    for i in range(0, len(words), step):
        chunk = words[i : i + chunk_size]
        if len(chunk) < 30:
            break
        chunks.append(" ".join(chunk))
    return chunks


def setup_corpus():
    client = PersistentClient(path=str(CHROMA_DIR))

    embedding_fn = SentenceTransformerEmbeddingFunction(model_name="all-MiniLM-L6-v2")

    collection = client.get_or_create_collection(
        name=COLLECTION_NAME, embedding_function=embedding_fn, metadata={"hnsw:space": "cosine"}
    )

    if collection.count() > 0:
        print(f"Already ingested: {collection.count()} chunks in '{COLLECTION_NAME}'.")
        print("Delete chroma_db/ and re-run to rebuild.")
        return collection

    corpus_files = sorted(CORPUS_DIR.glob("*.txt"))
    if not corpus_files:
        print(f"No .txt files found in {CORPUS_DIR}")
        return collection

    all_ids, all_documents, all_metadatas = [], [], []

    for filepath in corpus_files:
        text = filepath.read_text(encoding="utf-8", errors="ignore")
        chunks = chunk_text(text)

        for i, chunk in enumerate(chunks):
            all_ids.append(f"{filepath.stem}_{i}")
            all_documents.append(chunk)
            all_metadatas.append({"source": filepath.name, "chunk_index": i})

        print(f"  {filepath.name}: {len(chunks)} chunks")

    batch_size = 100
    for i in range(0, len(all_ids), batch_size):
        collection.add(
            ids=all_ids[i : i + batch_size],
            documents=all_documents[i : i + batch_size],
            metadatas=all_metadatas[i : i + batch_size],
        )

    print(f"\nDone. {collection.count()} total chunks stored in '{COLLECTION_NAME}'.")
    return collection


if __name__ == "__main__":
    setup_corpus()
