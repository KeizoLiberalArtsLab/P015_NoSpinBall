import csv,json,base64
from pathlib import Path
p=Path('simulation')
def load(n):
    return [[float(r[k]) for k in ('T','Cd','Cy','YD','vyU')] for r in csv.DictReader((p/n).open())]
m=load('mobile-force.csv');c=load('mobile-control.csv')
v=(p/'mobile-velocity.bin').read_bytes()
assert len(v)==len(m)*111*51*2 and len(c)==len(m)==294
# Same warm-up/forcing and grid: both runs match before the body is released.
assert c[0]==m[0] and all(row[3]==0 for row in c)
assert max(abs(a[2]-b[2]) for a,b in zip(c,m))>.03
assert min(a[2] for a in m)<-.15 and max(a[2] for a in m)>.15
assert min(a[1] for a in m)>0.1
print('frames',len(m),'side coefficient',min(a[2] for a in m),max(a[2] for a in m),'center excursion/D',min(a[3] for a in m),max(a[3] for a in m),'max |ΔCy| vs fixed volume forcing',max(abs(a[2]-b[2]) for a,b in zip(c,m)))
Path('dist/wake-mobile.js').write_text('window.WAKE_MOBILE='+json.dumps({'force':[row[:4] for row in m],'velocity':base64.b64encode(v).decode()},separators=(',',':'))+';\n')
