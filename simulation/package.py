import base64,csv,json
from pathlib import Path
p=Path('simulation')
f=[[float(r['T']),float(r['Cd']),float(r['Cy'])] for r in csv.DictReader((p/'force.csv').open())]
v=(p/'velocity.bin').read_bytes()
assert len(v)==len(f)*111*51*2 and len(f)>200
assert min(r[1] for r in f)>0 and min(r[2] for r in f)<-.15 and max(r[2] for r in f)>.15
print('frames',len(f),'Cd',min(r[1] for r in f),max(r[1] for r in f),'Cy',min(r[2] for r in f),max(r[2] for r in f))
Path('dist/wake-data.js').write_text('window.WAKE_DATA='+json.dumps({'force':f,'velocity':base64.b64encode(v).decode()},separators=(',',':'))+';\n')
