"""Load private AI prompt texts without storing them in service source code."""
import json
from pathlib import Path


PROMPTS_PATH = Path(__file__).resolve().parents[2] / "private_config" / "ai_prompts.json"


def load_ai_prompts() -> tuple[str, str]:
    """Fail explicitly on missing/invalid configuration, without logging its content."""
    try:
        data = json.loads(PROMPTS_PATH.read_text(encoding="utf-8"))
    except FileNotFoundError:
        raise RuntimeError(
            "AI prompt configuration is missing: private_config/ai_prompts.json. "
            "Restore the private configuration before starting the bot."
        ) from None
    except (OSError, ValueError):
        raise RuntimeError("AI prompt configuration cannot be read or is invalid JSON.") from None

    keys = ("COMMENT_SYSTEM_PROMPT", "REPLY_SYSTEM_PROMPT")
    if not isinstance(data, dict) or any(
        not isinstance(data.get(key), str) or not data[key].strip() for key in keys
    ):
        raise RuntimeError(
            "AI prompt configuration requires non-empty COMMENT_SYSTEM_PROMPT "
            "and REPLY_SYSTEM_PROMPT strings."
        )
    return data[keys[0]], data[keys[1]]
