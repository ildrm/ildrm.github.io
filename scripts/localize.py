"""Offline locale pack audit and optional compilation of locally edited JSON dictionaries.

No translation model downloads, network requests, or external translation APIs.
Run without arguments to validate the shipped packs; use --import-json PATH to
compile locally prepared translations. English remains embedded in the site.
"""
import argparse, json, pathlib, re
ROOT=pathlib.Path(__file__).resolve().parents[1]
D=ROOT/'dist' if (ROOT/'dist').is_dir() else ROOT
LANGS='fa ar bn ur tr de fr es it pt nl ru uk pl zh-CN ja ko hi id'.split()
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--import-json',type=pathlib.Path)
args=parser.parse_args()
for lang in LANGS:
    pack=D/'locales'/f'{lang}.mjs'
    if args.import_json:
        original=args.import_json/f'{lang}.json'
        if original.exists():
            d=json.loads(original.read_text(encoding='utf-8'))
            assert isinstance(d,dict) and all(isinstance(x,str) and x.strip() for x in d.values()),lang
            pack.write_text('// Bundled locale; no translation API.\nexport default '+json.dumps(d,ensure_ascii=False,indent=1)+';\n',encoding='utf-8')
    s=pack.read_text(encoding='utf-8')
    d=json.loads(re.search(r'export default\s+(\{.*\})\s*;',s,re.S)[1])
    assert d and all(isinstance(x,str) and x.strip() for x in d.values()),lang
    print(lang,len(d),'static entries')
assert not (D/'locales'/'he.mjs').exists()
print('Offline locale audit passed.')
