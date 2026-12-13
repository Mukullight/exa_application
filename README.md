# Exa application: Mukul Namagiri

Portfolio, resume and cover letter for the Solutions Architect role at Exa, San Francisco.

Live site: https://mukullight.github.io/exa_application/

- [Resume (PDF)](docs/assets/Mukul_Namagiri_Resume_Exa.pdf)
- [Cover letter (PDF)](docs/assets/Mukul_Namagiri_Cover_Letter_Exa.pdf)

## Working on it

Built with MkDocs and a custom theme (`theme/main.html`, `docs/assets/site.css`, `docs/assets/site.js`).

```
mkdocs serve                    # preview locally
python3 application/build.py    # rebuild both PDFs (needs google-chrome)
mkdocs gh-deploy                # publish to the gh-pages branch
```

The CV keeps the layout of the original, restyled in `application/print.css`. The cover letter is one page. Its text lives in two places: `application/letter_body.html` (PDF) and `docs/about_me/me.md` (site).

This is a personal application and is not affiliated with Exa.
