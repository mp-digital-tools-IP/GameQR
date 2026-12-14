"""Bundle the game and controller in a single file with no external asset requests.
Run with Python 3 and esbuild on PATH. The two-device mode still needs a network.
"""
import base64
import json
from pathlib import Path
import re
import subprocess
import tempfile

root = Path(__file__).resolve().parents[1]
src = root / 'play'


def data(file, mime):
    return 'data:' + mime + ';base64,' + base64.b64encode(file.read_bytes()).decode('ascii')


images = {p.name: data(p, 'image/' + p.suffix[1:]) for p in [*sorted(src.glob('toy-*.webp')), src/'polytech.png']}
css = (src / 'style.css').read_text(encoding='utf-8')
for font in ['latin', 'cyrillic']:
    css = css.replace('./' + font + '.woff2', data(src/(font + '.woff2'), 'font/woff2'))
with tempfile.TemporaryDirectory() as temp:
    folder = Path(temp)
    for name in ['ui', 'art', 'logic', 'machine', 'qr', 'careers', 'link', 'relay', 'main']:
        code = (src/(name + '.js')).read_text(encoding='utf-8')
        code = re.sub(r"from '(\./\w+)\.js[^']*'", r"from '\1.js'", code)
        if name == 'art':
            needle = 'export const asset=name=>folder+name;'
            assert needle in code
            code = code.replace(needle, 'const images=' + json.dumps(images) +
                                ";\nexport const asset=name=>images[name.split('?')[0]];")
        (folder/(name + '.js')).write_text(code, encoding='utf-8')
    subprocess.run(['esbuild', 'main.js', '--bundle', '--target=safari15,chrome96',
                    '--outfile=game.js', '--format=iife', '--minify'], check=True, cwd=folder)
    parts = [(src/f).read_text(encoding='utf-8') for f in ('paho-mqtt-min.js', 'peerjs.min.js')]
    parts.append((folder/'game.js').read_text(encoding='utf-8'))

licenses = ['qr-LICENSE.txt', 'rubik-LICENSE.txt', 'peerjs-LICENSE.txt', 'paho-edl-v10.txt', 'paho-epl-v10.txt']
license_text = '\n'.join((src/f).read_text(encoding='utf-8') for f in licenses)
header = (root/'index.html').read_text(encoding='utf-8').split('  <meta name="description"')[0]
doc = header.replace('<html lang=', '<html data-portable lang=') + '<meta name="referrer" content="no-referrer"><title>Poly Grab · Московский Политех</title>'
doc += '<link rel="icon" href="' + data(root/'favicon.svg', 'image/svg+xml') + '"><style>' + css + '</style>'
doc += '</head><body><main id="game"></main>'
for part in parts:
    part = re.sub(r'(?m)^//# sourceMappingURL=.*$', '', part)
    doc += '<script>' + part.replace('</script', '<\\/script') + '\n</script>\n'
doc += '<!--\n' + license_text.replace('--', '—') + '\n--></body></html>'
(src/'PolyGrab.html').write_text(doc, encoding='utf-8')

