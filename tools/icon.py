from PIL import Image, ImageDraw, ImageFont
S=1024
im=Image.new('RGB',(S,S),'#f8f4ec'); d=ImageDraw.Draw(im)
# polka dots
for y in range(0,S+60,64):
  for x in range((y//64)%2*32,S+60,64):
    d.ellipse([x-7,y-7,x+7,y+7],fill='#f3d3df')
# notebook
L,T,R,B=170,215,854,880
d.rounded_rectangle([L+18,T+22,R+18,B+22],60,fill='#2b1d2e')
d.rounded_rectangle([L,T,R,B],60,fill='#e2508e',outline='#1d1a1c',width=16)
# checker strip bottom
cs=34
d.rounded_rectangle([L,B-110,R,B],60,fill='#fff',outline='#1d1a1c',width=16)
for i,x in enumerate(range(L+8,R-8,cs)):
  for j,y in enumerate(range(B-102,B-8,cs)):
    if (i+j)%2==0: d.rectangle([x,y,min(x+cs,R-8),min(y+cs,B-8)],fill='#1d1a1c')
d.rectangle([L+8,B-110,R-8,B-102],fill='#1d1a1c')
d.rounded_rectangle([L,T,R,B],60,outline='#1d1a1c',width=16)
# spiral rings
for x in range(L+70,R-40,82):
  d.rounded_rectangle([x-14,T-70,x+14,T+60],14,fill='#f8f4ec',outline='#1d1a1c',width=12)
# cubes
f=ImageFont.truetype('fredoka.ttf',200)
for ch,cx,rot in (('2',368,-6),('7',656,5)):
  c=Image.new('RGBA',(330,330),(0,0,0,0)); cd=ImageDraw.Draw(c)
  cd.rounded_rectangle([45,55,285,295],54,fill='#d6d2cd')
  cd.rounded_rectangle([45,40,285,280],54,fill='#ffffff',outline='#1d1a1c',width=6)
  cd.text((165,165),ch,font=f,fill='#1d1a1c',anchor='mm')
  c=c.rotate(rot,resample=Image.BICUBIC,expand=False)
  im.paste(c,(cx-165,500-165),c)
# small sun sticker
d.ellipse([724,300,804,380],fill='#ecc23a',outline='#1d1a1c',width=8)
for n,size in ((180,'apple-touch-icon.png'),(192,'icon-192.png'),(512,'icon-512.png'),(32,'favicon.png')):
  im.resize((n,n),Image.LANCZOS).save(size)
im.save('icon-1024.png')
