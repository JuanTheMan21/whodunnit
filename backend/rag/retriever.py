from pathlib import Path

from chromadb import PersistentClient
from chromadb.utils.embedding_functions import SentenceTransformerEmbeddingFunction

CHROMA_DIR = Path(__file__).parent.parent.parent / "chroma_db"
COLLECTION_NAME = "mystery_corpus"


def get_collection():
    client = PersistentClient(path=str(CHROMA_DIR))
    embedding_fn = SentenceTransformerEmbeddingFunction(model_name="all-MiniLM-L6-v2")
    return client.get_collection(name=COLLECTION_NAME, embedding_function=embedding_fn)


def query_corpus(query: str, n_results: int = 3) -> list[dict]:
    collection = get_collection()
    results = collection.query(
        query_texts=[query], n_results=n_results, include=["documents", "metadatas", "distances"]
    )
    output = []
    for doc, meta, dist in zip(
        results["documents"][0],
        results["metadatas"][0],
        results["distances"][0],
        strict=False,
    ):
        output.append(
            {
                "text": doc,
                "source": meta["source"],
                "chunk_index": meta["chunk_index"],
                "similarity_score": round(1 - dist, 3),  # convert distance → similarity
            }
        )
    return output


if __name__ == "__main__":
    results = query_corpus("country house murder, wealthy victim, multiple suspects")
    for r in results:
        print(f"\n[{r['source']} | score: {r['similarity_score']}]")
        print(r["text"][:300])
