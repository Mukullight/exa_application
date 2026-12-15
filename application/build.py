"""Builds the CV (A4) and cover letter (US Letter) PDFs with headless Chrome.

    python3 application/build.py

    cv.html                        -> docs/assets/Mukul_Namagiri_Resume_Exa.pdf
    letter_body.html + print.css   -> docs/assets/Mukul_Namagiri_Cover_Letter_Exa.pdf

The CV keeps the layout of the Apollo Research CV in the Exa palette. It is one
complete HTML page, text and styles together; contours-dark.svg is its
background artwork. The PDFs are written to docs/assets/, where the site links
to them. Needs google-chrome and pdfinfo.
"""
import re
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / 'docs/assets'
SITE = 'https://mukullight.github.io/exa_application/'

LETTER = '''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>{title}</title>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono:wght@400&family=Newsreader:opsz,wght@6..72,400&display=block" rel="stylesheet">
<style>{css}</style></head><body class="letter">
<header><div class="top"><h1>Mukul Namagiri</h1><p class="for">Cover letter for Exa</p></div>
<p class="contact"><a href="mailto:mukul.namagiri.pm@gmail.com">mukul.namagiri.pm@gmail.com</a><span>+91 95501 21741</span><a href="https://github.com/Mukullight">github.com/Mukullight</a><a href="https://www.linkedin.com/in/mukul-namagiri-434427190/">LinkedIn</a><a href="{site}">Portfolio</a></p></header>
<main>{body}</main></body></html>'''


def pages(pdf):
    info = subprocess.run(['pdfinfo', str(pdf)], capture_output=True, text=True).stdout
    return int(re.search(r'Pages:\s+(\d+)', info).group(1))


def print_pdf(src, name, max_pages):
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(['google-chrome', '--headless=new', '--disable-gpu', '--no-pdf-header-footer',
                        f'--user-data-dir={tmp}/profile', '--virtual-time-budget=10000',
                        f'--print-to-pdf={OUT / name}', src.as_uri()], check=True, stderr=subprocess.DEVNULL)
    n = pages(OUT / name)
    print(f'wrote {OUT / name} ({n} page{"s" if n > 1 else ""})')
    if n > max_pages:
        sys.exit(f'{name} runs to {n} pages; trim it to {max_pages}.')


def letter():
    html = LETTER.format(title='Mukul Namagiri, Cover letter for Exa', site=SITE,
                         css=(HERE / 'print.css').read_text(), body=(HERE / 'letter_body.html').read_text())
    with tempfile.TemporaryDirectory() as tmp:
        src = Path(tmp) / 'letter.html'
        src.write_text(html)
        print_pdf(src, 'Mukul_Namagiri_Cover_Letter_Exa.pdf', 2)


if __name__ == '__main__':
    print_pdf(HERE / 'cv.html', 'Mukul_Namagiri_Resume_Exa.pdf', 2)
    if '--cv-only' not in sys.argv:
        letter()
