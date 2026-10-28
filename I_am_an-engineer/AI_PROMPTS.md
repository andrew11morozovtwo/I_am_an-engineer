# Private AI prompt configuration

The service code stays in Git. Prompt texts are stored separately in
`private_config/ai_prompts.json`, relative to this bot directory.
The entire `private_config/` directory is ignored by the workspace Git repository.
Do not force-add it or copy prompt texts into tracked files, logs, or documentation.

The file must contain a JSON object with two non-empty string values:
`COMMENT_SYSTEM_PROMPT` and `REPLY_SYSTEM_PROMPT`.
No default prompt texts are embedded in source code.

After cloning from GitHub, restore this file from a private backup before
starting the bot. A missing or invalid file causes a configuration error.
Keep a private backup: Git cannot restore ignored files.

The private configuration is needed at runtime. Do not exclude it from the
published application's files. Git ignore rules and publishing file selection
are separate concerns; verify the private file is included before publishing
from a fresh environment.

Changes take effect after restarting the bot. The published bot needs to be
published again to receive workspace changes.

Moving the texts does not remove copies from earlier Git commits or already
published application versions. Removing historical copies requires a separate,
explicitly approved Git history cleanup.
