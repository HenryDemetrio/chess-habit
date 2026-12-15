"""Pack ready-to-play audio by lesson. Run after voice.py."""
from pathlib import Path
import json,zipfile
def save(name,clips):
    with zipfile.ZipFile('voices/'+name+'.zip','w') as archive:
        for clip in clips:
            filename=clip+'.mp3'
            archive.writestr(zipfile.ZipInfo(filename),Path('public/voice',filename).read_bytes())
for o in json.load(open('src/openings.json')):
    save(o['id'],[o['id']+'-'+str(n+1) for n in range(len(o['line']))])
for i in range(5):
    ids=[p['id'] for p in json.load(open('src/puzzles.json')) if p['group']==i]
    for n in range(0,len(ids),7):
        save('grupo-%d-%02d'%(i,n//7+1),ids[n:n+7])
save('finais',[f['id'] for f in json.load(open('src/finals.json'))])
