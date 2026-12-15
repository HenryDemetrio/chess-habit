"""python scripts/voice.py path/to/pt_BR-cadu-medium.onnx"""
import json,re,sys,subprocess,os
from pathlib import Path
from piper_tts import PiperVoice
base=Path('public/voice')
base.mkdir(parents=True,exist_ok=True)
voice=PiperVoice.load(sys.argv[1])
def render(key,text):
 path=base/(key+'.mp3')
 if path.exists():return
 text=re.sub(r'\b([a-h])([1-8])\b',lambda m:dict(zip('abcdefgh','á bê cê dê é éfe gê agá'.split()))[m[1]]+' '+['','um','dois','três','quatro','cinco','seis','sete','oito'][int(m[2])],text)
 audio=b''.join(x.audio_int16_bytes for x in voice.synthesize(text))
 assert len(audio)>10000
 subprocess.run(['ffmpeg','-loglevel','error','-f','s16le','-ar','22050','-i','-','-ac','1','-b:a','40k','-threads','1',str(path)],input=audio,check=True)
 print(key,path.stat().st_size,flush=True)
for p in json.load(open('src/puzzles.json')):
 render(p['id'],p['why'])
for o in json.load(open('src/openings.json')):
 for i,(_,note) in enumerate(o['line']):render(o['id']+'-'+str(i+1),note)
for f in json.load(open('src/finals.json')):
 render(f['id'],f['why'])
