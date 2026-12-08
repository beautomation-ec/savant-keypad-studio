#!/usr/bin/env python3
"""Consolida app.js + app_2.js + app_3.js en index.html (script único, sin build)."""
import base64, re, sys
BASE = '/home/user/beautomation/'
import subprocess, os
# 0) regenerar el bundle SIEMPRE desde las fuentes (merge idempotente)
subprocess.run([sys.executable, BASE + '_merge.py'], cwd=BASE, check=True)
idx = open(BASE+'index.html', encoding='utf-8').read()
bundle = open('/tmp/bundle.js', encoding='utf-8').read()
try:
    b = base64.b64encode(open(BASE+'assets/portada.jpg','rb').read()).decode()
except FileNotFoundError:
    b = None
i = idx.index('<script>\n') + len('<script>\n'); j = idx.rindex('\n</script>')
new = idx[:i] + bundle + idx[j:]
if b:
    new = re.sub(r'src="data:image/jpeg;base64,[^"]*"', f'src="data:image/jpeg;base64,{b}"', new)
open(BASE+'index.html','w',encoding='utf-8').write(new)
print(f'index.html: {len(new)/1024:.1f} KB · creds={new.count("kcavsuditigfalenalgn")} · portada={"data:image/jpeg" in new}')
