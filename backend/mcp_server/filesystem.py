from pathlib import Path

from mcp.server.fastmcp import FastMCP

CASES_DIR = Path(__file__).resolve().parents[2] / "cases"

mcp = FastMCP("filesystem")


@mcp.tool()
def write_case_file(session_id: str, filename: str, content: str) -> str:
    """Write content to cases/{session_id}/{filename}, creating the directory if needed."""
    session_dir = CASES_DIR / session_id
    session_dir.mkdir(parents=True, exist_ok=True)
    (session_dir / filename).write_text(content, encoding="utf-8")
    return "written"


@mcp.tool()
def read_case_file(session_id: str, filename: str) -> str:
    """Read and return the content of cases/{session_id}/{filename}."""
    file_path = CASES_DIR / session_id / filename
    if not file_path.is_file():
        return f"error: file not found: {filename}"
    return file_path.read_text(encoding="utf-8")


@mcp.tool()
def list_case_files(session_id: str) -> list[str]:
    """Return a list of filenames in cases/{session_id}/."""
    session_dir = CASES_DIR / session_id
    if not session_dir.is_dir():
        return []
    return [p.name for p in session_dir.iterdir() if p.is_file()]


if __name__ == "__main__":
    mcp.run()
