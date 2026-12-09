#!/usr/bin/env python3
"""Builds the two packages from the project folder.

  spacesage.zip           the complete project (code, pictures, audio, docs, tests) for GitHub, Netlify or Vercel
  spacesage-preview.html  one file with everything inside, for previewing in a single page

Usage (from the project folder):   python3 tools/build.py [output-folder]
Default output folder: dist/ inside the project (ignored by git).
"""
import base64, io, re, sys, tempfile, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT / 'dist'
SKIP_DIRS = {'__pycache__'}


def wanted(rel: Path, skip_audio: bool) -> bool:
    if any(part in SKIP_DIRS for part in rel.parts):
        return False
    if skip_audio and rel.parts[0] == 'audio':
        return False
    return True


def zip_project(dest: Path, skip_audio: bool = False) -> Path:
    with zipfile.ZipFile(dest, 'w', zipfile.ZIP_DEFLATED) as z:
        for p in sorted(ROOT.rglob('*')):
            if p.is_file():
                rel = p.relative_to(ROOT)
                if wanted(rel, skip_audio):
                    z.write(p, Path('spacesage') / rel)
    return dest


def build_preview(out_file: Path, zip_bytes: bytes) -> None:
    html = (ROOT / 'index.html').read_text(encoding='utf-8')
    css = (ROOT / 'style.css').read_text(encoding='utf-8')
    html = html.replace('<link rel="stylesheet" href="style.css">', '<style>\n' + css + '\n</style>')
    # every script tag becomes an inline script, in the same order
    def inline(m):
        src = (ROOT / m.group(1)).read_text(encoding='utf-8')
        if m.group(1) == 'js/app.js':
            # pictures become data links, so the single file needs no other files
            def pic(p):
                data = base64.b64encode((ROOT / p.group(1)).read_bytes()).decode()
                return 'src:"data:image/jpeg;base64,' + data + '"'
            src, n = re.subn(r'src:"images/([\w.-]+\.jpg)"', lambda p: pic(re.match(r'(images/[\w.-]+\.jpg)', 'images/' + p.group(1))), src)
            assert n == 11, f'expected 11 pictures, found {n}'
        block = '<script>\n' + src + '\n</script>'
        if m.group(1) == 'js/site.js':
            # the download button reads the ZIP from here (the single file cannot read files from disk)
            block = ('<script>window.__ZIP="' + base64.b64encode(zip_bytes).decode() + '";</script>\n' + block)
        return block
    html, n = re.subn(r'<script src="(js/[\w.-]+\.js)"></script>', inline, html)
    assert n == 5, f'expected 5 scripts, found {n}'
    assert 'href="style.css"' not in html and 'src="images/' not in html
    out_file.write_text(html, encoding='utf-8')


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    full = zip_project(OUT / 'spacesage.zip')
    with tempfile.TemporaryDirectory() as tmp:
        src_zip = zip_project(Path(tmp) / 'source.zip', skip_audio=True)   # small enough to embed
        build_preview(OUT / 'spacesage-preview.html', src_zip.read_bytes())
    print('wrote', full, f'({full.stat().st_size/1048576:.1f} MB)')
    print('wrote', OUT / 'spacesage-preview.html', f'({(OUT / "spacesage-preview.html").stat().st_size/1048576:.2f} MB)')
