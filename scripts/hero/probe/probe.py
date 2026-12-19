import json,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parents[1]))
import build_hero as B
from PIL import Image, ImageDraw
P={p['sku']:p for p in json.loads((B.ROOT/'src/data/shopify-products.json').read_text())['products']}
ids=[s for s in open(Path(__file__).parent/'ids.txt').read().split()]
out=Path(__file__).parent/'out'; out.mkdir(exist_ok=True)
tiles=[]
for s in ids:
    sku,_,n=s.partition(':')
    p=P.get(sku)
    if not p: print('no',sku); continue
    for i,u in enumerate((p['images'])[int(n or 0):int(n or 0)+(1 if n else 3)]):
        try:
            src=B.fetch(u).convert('RGB'); src.thumbnail((1600,1600)); c=B.cutout(src); bad=B.check(c)
            print(sku,i,src.size,bad)
            bb=c.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox(); c=c.crop(bb)
            name=f"{sku}_{int(n or 0)+i}"
            k=c.copy(); k.thumbnail((1100,1000)); k.save(out/f'{name}.webp',quality=86)
            c.thumbnail((280,280)); tiles.append((name+(' X '+bad if bad else ''),c))
        except Exception as e: print(sku,i,e)
W=Image.new('RGB',(6*290,310*((len(tiles)+5)//6)),'#345')
d=ImageDraw.Draw(W)
for j,(n,c) in enumerate(tiles):
    x,y=j%6*290,j//6*310; W.paste(c,(x+5,y+5),c); d.text((x+5,y+292),n,fill='white')
W.save(out/'sheet.jpg',quality=85)
