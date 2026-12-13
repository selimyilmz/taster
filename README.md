# Taster site

The **Taster** investor site (formerly Tesseract) presents the trust workflow for AI agents and their components, alongside the controlled Linux execution prototype and its current validation scope. The design follows `docs/marka/taster/design.md` in the ajan-guvenligi repository.

- **Live Site:** https://selimyilmz.github.io/tesseract/
- **Walkthrough requests:** [Email the founder](mailto:selyilmaz26@ku.edu.tr?subject=Taster%20walkthrough).

## Local Preview

```bash
python -m http.server 8000 --bind 127.0.0.1 --directory site
```

## Verification

```bash
python scripts/check_contrast.py site/styles.css
node --check site/taster.js
```
