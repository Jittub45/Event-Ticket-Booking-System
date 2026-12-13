# Original AI conversation evidence

This directory holds assessment-related histories only. The two `rollout-*.jsonl` files retain Codex's original JSONL record structure. The 2026-12-11 session is complete; six AWS signed-URL credential fields in two occurrences were redacted as permitted by the assessment. The 2026-12-13 session is a **provisional snapshot of an active session**, not a completed export. Its final bytes cannot be captured until that session ends.

## ChatGPT conversations still needed

The local Codex store does not contain the original ChatGPT conversations. For each assessment-related ChatGPT conversation, use ChatGPT's **Share** action to create a public read-only conversation link and put the complete links in `prompts/chatgpt-share-links.md`, one link per conversation. Check every link in a signed-out browser before submission. Share links may be visible to anyone holding them, so review them for credentials and personal information first.

Alternatively, in ChatGPT open **Profile → Settings → Data Controls → Export → Confirm export** and download the original ZIP from the emailed link. Preserve the assessment-related conversation records in their exported format under `prompts/`; do not rewrite or summarize messages, and do not commit unrelated personal conversations. The export can take several days and its download link expires. Ask a follow-up Codex session to identify the relevant original records and apply only the PDF's permitted privacy redactions if assistance is needed.

## Capturing the active Codex session after it ends

1. End the current Codex session. Its local source is `%USERPROFILE%\.codex\sessions\2026\12\13\rollout-2026-12-13T11-07-55-01a26de8-5dca-74d3-9514-6f7f036e8113.jsonl`.
2. In a later session, confirm the source file has stopped growing. Copy its complete bytes to the matching filename here, preserving JSONL format and every record. Review only for credentials, personal information, and local paths eligible for redaction under the PDF. Record any redactions without changing message order or content otherwise.
3. Parse every JSONL line, compare source and destination record counts, and verify the final record is present. Commit the completed export and regenerate and verify `Jitendra-Kumar.bundle` **after** that commit.

Every new Codex session used for this assessment also needs its own complete original export after it ends. A live snapshot must never be labelled complete.
