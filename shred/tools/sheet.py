import sys; from PIL import Image
f=sys.argv[2:]; c=2; ims=[Image.open(x) for x in f]; w,h=ims[0].size; s=Image.new('RGB',(w*c,h*((len(f)+c-1)//c)))
for i,m in enumerate(ims): s.paste(m,((i%c)*w,(i//c)*h))
s.thumbnail((1920,2000)); s.save(sys.argv[1],quality=86)
