"""Assemble the phone application into one classic HTML document.
The code field and QR join work without dynamic imports or external scripts.
Use Python 3 and esbuild from PATH, then publish play/pad.html.
"""
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory

tools = Path(__file__).resolve().parent
src = tools.parent / 'play'
page = (tools / 'pad.template.html').read_text(encoding='utf-8')
css = (src / 'style.css').read_text(encoding='utf-8').replace('url(./', 'url(./play/')
page = page.replace('/*STYLE*/', css)
with TemporaryDirectory() as d:
    folder = Path(d)
    for name in ['ui','art','logic','qr','careers','link','post','relay','main']:
        code = (src / (name + '.js')).read_text(encoding='utf-8')
        code = re.sub(r"from '(\./\w+)\.js[^']*'", r"from '\1.js'", code)
        if name == 'main':
            # Do not ship the claw simulation to the phone.
            code = code.replace("import {machine} from './machine.js';", '')
            code = code[:code.index('function display(){')] + code[code.index('function pad(){'):]
            code = code.replace('if(phone)pad();else display();','pad();')
        (folder / (name + '.js')).write_text(code, encoding='utf-8')
    subprocess.run(['esbuild','main.js','--bundle','--target=es2018','--format=iife',
                    '--minify','--outfile=client.js'], check=True, cwd=folder)
    client = (folder/'client.js').read_text(encoding='utf-8')
    assert 'import(' not in client and 'display()' not in client
    page = page.replace('/*BUNDLE*/',client.replace('</script','<\\/script'))

scripts = []
for name in ['paho-mqtt-min.js','peerjs.min.js']:
    chunk = (src/name).read_text(encoding='utf-8')
    chunk = re.sub(r'(?m)^//# sourceMappingURL=.*$', '', chunk)
    scripts.append('<script>\n'+chunk.replace('</script','<\\/script')+'\n</script>')
page = page.replace('<!--LIBRARIES-->','\n'.join(scripts))
licenses = ['peerjs-LICENSE.txt','paho-edl-v10.txt','qr-LICENSE.txt']
text = '\n'.join((src/name).read_text(encoding='utf-8') for name in licenses)
page = page.replace('</body>', '<!--\n'+text.replace('--','—')+'\n-->\n</body>')
(src / 'pad.html').write_text(page, encoding='utf-8')

