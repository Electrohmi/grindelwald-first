"""python3 tools/stamp.py <folder> <version>: for publishing only. Puts the version behind the address of every script and of the style sheet, so a phone
that kept yesterday's files never mixes them with today's. The scripts themselves stay as they are: an import map in index.html leads each one to its new address."""
import json,pathlib,re,sys
root,v=pathlib.Path(sys.argv[1]),sys.argv[2]
page=root/'index.html';s=page.read_text(encoding='utf8')
js=sorted('./'+p.relative_to(root).as_posix() for d in('js','lib')for p in(root/d).rglob('*.js'))
old=re.search(r'<script type="importmap">(.*?)</script>',s)
m={k:f'{u}?v={v}' for k,u in json.loads(old[1])['imports'].items()}|{f:f'{f}?v={v}' for f in js}
s=s.replace(old[0],'<script type="importmap">'+json.dumps({'imports':m},separators=(',',':'))+'</script>')
for a in('href="style.css"','src="js/main.js"'):
    assert s.count(a)==1,a
    s=s.replace(a,a[:-1]+f'?v={v}"')
page.write_text(s,encoding='utf8');print(len(js),'scripts,',v)
