import os
import sys
from pathlib import Path

_REPO_ROOT = str(Path(__file__).resolve().parent.parent)
if _REPO_ROOT not in sys.path:
    sys.path.insert(0, _REPO_ROOT)

from backend.app import create_app  # noqa: E402

init_on_boot = os.environ.get("INIT_DB_ON_BOOT", "true").strip().lower() != "false"
app = create_app(init_db=init_on_boot)
