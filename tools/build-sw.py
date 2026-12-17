#!/usr/bin/env python3
"""Writes sw.js: the offline service worker with the list of every file the site needs.

Run it after changing any site file (python3 tools/build-sw.py). The cache name carries a hash of all the files,
so visitors' browsers notice the change, download the new set in the background and use it from then on.
It also refreshes what the Help Assistant knows (tools/build-help.mjs → api/_help-knowledge.js), so its answers
follow the website. Pass --no-help to skip that.
"""
import hashlib, os, json, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {'.git', '.claude', 'docs', 'tools', 'node_modules', 'api', '__pycache__', 'nsfwjs'}   # nsfwjs: the picture checker, loaded only to upload
SKIP_FILES = {'sw.js', 'sitemap.xml', 'Nexellant.zip', 'README.md', 'vercel.json', 'package.json', 'package-lock.json'}
SKIP_EXT = {'.md', '.py', '.zip', '.txt'}
files = []
for d, dirs, names in os.walk(ROOT):
    dirs[:] = sorted(x for x in dirs if x not in SKIP_DIRS)
    for n in sorted(names):
        rel = os.path.relpath(os.path.join(d, n), ROOT).replace(os.sep, '/')
        if n in SKIP_FILES or os.path.splitext(n)[1] in SKIP_EXT or n.startswith('.'):
            continue
        files.append(rel)
h = hashlib.sha256()
for f in files:
    h.update(f.encode()); h.update(open(os.path.join(ROOT, f), 'rb').read())
version = h.hexdigest()[:10]
tpl = open(os.path.join(ROOT, 'tools', 'sw-template.js')).read()
out = tpl.replace('__VERSION__', version).replace('__FILES__', json.dumps(['./'] + files, indent=0).replace('\n', ''))
open(os.path.join(ROOT, 'sw.js'), 'w').write(out)
print(f'sw.js: {len(files)} files, version {version}')

if '--no-help' not in sys.argv:
    try:
        r = subprocess.run(['node', os.path.join(ROOT, 'tools', 'build-help.mjs')], cwd=ROOT, capture_output=True, text=True, timeout=600)
        print((r.stdout.strip().splitlines() or ['build-help: no output'])[-1] if r.returncode == 0 else
              'WARNING: the Help Assistant\'s knowledge was NOT refreshed (run node tools/build-help.mjs):\n' + r.stderr.strip()[-600:])
    except Exception as e:
        print('WARNING: the Help Assistant\'s knowledge was NOT refreshed (run node tools/build-help.mjs):', e)
