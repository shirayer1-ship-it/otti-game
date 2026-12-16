import sys,glob,os
from PIL import Image, ImageDraw
files=sorted(glob.glob(sys.argv[1])); out=sys.argv[2]; cell=int(sys.argv[3]) if len(sys.argv)>3 else 200
cols=int(sys.argv[4]) if len(sys.argv)>4 else 8
rows=(len(files)+cols-1)//cols
sheet=Image.new('RGB',(cols*cell,rows*(cell+16)),(120,120,130))
d=ImageDraw.Draw(sheet)
for i,f in enumerate(files):
  im=Image.open(f).convert('RGBA'); im.thumbnail((cell,cell))
  x=(i%cols)*cell; y=(i//cols)*(cell+16)
  # checker
  bg=Image.new('RGBA',(cell,cell),(200,90,200,255))
  bg.alpha_composite(im,((cell-im.width)//2,(cell-im.height)//2))
  sheet.paste(bg.convert('RGB'),(x,y)); d.text((x+3,y+cell+2),os.path.basename(f)[:28],fill=(255,255,255))
sheet.save(out)
