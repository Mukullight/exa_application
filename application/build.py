"""Builds the resume (two pages) and cover letter (one page) PDFs, A4, with headless Chrome.

    python3 application/build.py

Edit resume_body.html or letter_body.html, then re-run. The PDFs are written
to docs/assets/, where the site links to them.
"""
import subprocess, tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / 'docs/assets'
SITE = 'https://mukullight.github.io/exa_application/'
LETTER_DATE = '13 December 2026'

PAGE = '''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>{title}</title><base href="{base}/">
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono:wght@400&family=Newsreader:opsz,wght@6..72,400&display=block" rel="stylesheet">
<style>{css}</style></head><body class="{cls}">{body}</body></html>'''

STRIP = '<div class="strip"><span class="brand">MN</span><span class="x">✕</span><span class="lbl">Cover Letter</span><span class="lbl right">Solutions Architect, San Francisco</span></div>'


def letter():
    return f'''<section class="page">
<div class="band">{STRIP}<header class="hero">
<h1>Mukul Namagiri<em>.</em></h1>
<div class="contact">
<a href="mailto:mukul.namagiri.pm@gmail.com"><span class="label">Email:</span><b>mukul.namagiri.pm@gmail.com</b></a>
<div><span class="label">Mobile:</span><b>+91-9550121741</b></div>
<a href="https://github.com/mukullight"><span class="label">Github:</span><b>github.com/mukullight</b></a>
<a href="{SITE}"><span class="label">Portfolio:</span><b>mukullight.github.io/exa_application</b></a>
</div></header></div>
<main><p class="date">{LETTER_DATE}</p>{(HERE / 'letter_body.html').read_text()}</main>
</section>'''


def build(name, title, cls, body):
    html = PAGE.format(title=title, cls=cls, base=HERE.as_uri(), css=(HERE / 'print.css').read_text(), body=body)
    with tempfile.TemporaryDirectory() as tmp:
        src = Path(tmp) / 'doc.html'
        src.write_text(html)
        subprocess.run(['google-chrome', '--headless=new', '--disable-gpu', '--no-pdf-header-footer',
                        f'--user-data-dir={tmp}/profile', '--virtual-time-budget=10000',
                        f'--print-to-pdf={OUT / name}', src.as_uri()], check=True, stderr=subprocess.DEVNULL)
    print('wrote', OUT / name)


build('Mukul_Namagiri_Resume_Exa.pdf', 'Mukul Namagiri, CV', 'resume', (HERE / 'resume_body.html').read_text())
build('Mukul_Namagiri_Cover_Letter_Exa.pdf', 'Mukul Namagiri, Cover letter for Exa', 'letter', letter())
