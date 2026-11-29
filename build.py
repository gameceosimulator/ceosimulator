"""Gabungkan game/ menjadi dist/ceo-simulator.html, versi Artifact, dan zip kode sumber."""
import pathlib, re, zipfile
root = pathlib.Path(__file__).resolve().parent
g = root / 'game' if (root / 'game').is_dir() else root
html = (g / 'index.html').read_text()
html = html.replace('<link rel="stylesheet" href="style.css">', '<style>\n' + (g / 'style.css').read_text() + '</style>')
def inline(m):
    code = (g / m.group(1)).read_text()
    assert '</script' not in code.lower(), m.group(1)
    return f'<script>/* {m.group(1)} */\n{code}</script>'
html = re.sub(r'<script src="([^"]+)"></script>', inline, html.replace('<!--scripts-->\n', ''))
dist = root / 'dist'; dist.mkdir(exist_ok=True)
(dist / 'ceo-simulator.html').write_text(html)

# Versi Artifact: tanpa kerangka dokumen (ditambahkan saat terbit)
head = re.search(r'<head>(.*?)</head>', html, re.S).group(1)
head = re.sub(r'<meta (charset|name="viewport")[^>]*>\n?', '', head)
head = head.replace('<title>CEO Simulator</title>', '<title>CEO Simulator: Business Empire</title>')
body = re.search(r'<body>(.*)</body>', html, re.S).group(1)
(dist / 'artifact.html').write_text(head.strip() + '\n' + body.strip() + '\n')

if g != root:
    with zipfile.ZipFile(dist / 'ceo-simulator-source.zip', 'w', zipfile.ZIP_DEFLATED) as z:
        z.write(root / 'build.py', 'ceo-simulator/build.py')
        z.write(dist / 'ceo-simulator.html', 'ceo-simulator/ceo-simulator.html')
        for f in sorted(g.rglob('*')):
            if f.is_file(): z.write(f, f'ceo-simulator/{f.relative_to(g)}')
print(len(html))
