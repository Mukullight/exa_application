"""Builds the resume and cover letter PDFs (US Letter) with headless Chrome.

    python3 application/build.py

Edit resume_body.html or letter_body.html, then re-run. The PDFs are written
to docs/assets/, where the site links to them.
"""
import subprocess, tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / 'docs/assets'
SITE = 'https://mukullight.github.io/exa_application/'

PAGE = '''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>{title}</title>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono:wght@400&family=Newsreader:opsz,wght@6..72,400&display=block" rel="stylesheet">
<style>{css}</style></head><body class="{cls}">
<header><div class="top"><h1>Mukul Namagiri</h1><p class="for">{kicker}</p></div>
<p class="contact"><a href="mailto:mukul.namagiri.pm@gmail.com">mukul.namagiri.pm@gmail.com</a><span>+91 95501 21741</span><a href="https://github.com/Mukullight">github.com/Mukullight</a><a href="https://www.linkedin.com/in/mukul-namagiri-434427190/">LinkedIn</a><a href="{site}">Portfolio</a></p></header>
<main>{body}</main></body></html>'''


def build(name, title, kicker, cls):
    html = PAGE.format(title=title, kicker=kicker, cls=cls, site=SITE,
                       css=(HERE / 'print.css').read_text(), body=(HERE / f'{cls}_body.html').read_text())
    with tempfile.TemporaryDirectory() as tmp:
        src = Path(tmp) / 'doc.html'
        src.write_text(html)
        subprocess.run(['google-chrome', '--headless=new', '--disable-gpu', '--no-pdf-header-footer',
                        f'--user-data-dir={tmp}/profile', '--virtual-time-budget=10000',
                        f'--print-to-pdf={OUT / name}', src.as_uri()], check=True, stderr=subprocess.DEVNULL)
    print('wrote', OUT / name)


build('Mukul_Namagiri_Resume_Exa.pdf', 'Mukul Namagiri, Resume', 'For Exa: Solutions Architect, San Francisco', 'resume')
build('Mukul_Namagiri_Cover_Letter_Exa.pdf', 'Mukul Namagiri, Cover letter for Exa', 'Cover letter for Exa', 'letter')
