# Document Upload & Verification Guidelines

## Accepted Formats & Size Limits
- **Allowed formats:** PDF (`.pdf`), JPEG (`.jpg`, `.jpeg`), and PNG (`.png`).
- **Maximum file size:** `5 MB` per file.
- **Security check:** File contents must match the declared format (magic-byte verified); empty or corrupted files are rejected.

## Quality & Matching Rules
- Upload clear, uncropped scans or digital PDFs so OCR extraction can read your Full Name, Date of Birth, Board, Passing Year, and Percentage accurately.
- **Date of Birth Rule:** Your Date of Birth on the application form must match your official Class 10 Marksheet (`YYYY-MM-DD`).
- **Replacement Uploads:** Replacing a document creates a new version (`v2`, `v3`) while preserving prior versions in history.
- **Low-Confidence Extractions:** If a scan is blurry (`confidence < 70%`), it is flagged for human review rather than rejected automatically.

