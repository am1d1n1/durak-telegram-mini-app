from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import random, math

OUT = Path(__file__).resolve().parents[1] / 'assets' / 'discord'
OUT.mkdir(parents=True, exist_ok=True)
random.seed(21)

FONT = 'C:/Windows/Fonts/arialbd.ttf'
FONT_REG = 'C:/Windows/Fonts/arial.ttf'
GOLD = (241, 196, 106)
GREEN = (8, 57, 39)
NAVY = (7, 25, 42)
BLUE = (43, 72, 161)

def font(size, bold=True):
    return ImageFont.truetype(FONT if bold else FONT_REG, size)

def rounded_card(draw, box, fill=(249,248,241), radius=16, back=False):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=(255,255,255), width=2)
    if back:
        x0,y0,x1,y1=box
        draw.rounded_rectangle((x0+8,y0+8,x1-8,y1-8), radius=max(5,radius-5), outline=(218,226,255), width=2)
        for x in range(x0+12,x1-12,18):
            draw.line((x,y0+12,x1-(x-x0),y1-12), fill=(74,103,190), width=2)
            draw.line((x,y1-12,x1-(x-x0),y0+12), fill=(74,103,190), width=2)

def felt(size, cover=False):
    w,h=size
    im=Image.new('RGB',size,NAVY)
    p=im.load()
    for y in range(h):
        for x in range(w):
            dx=(x-w*.5)/(w*.75); dy=(y-h*.48)/(h*.8)
            glow=max(0,1-math.sqrt(dx*dx+dy*dy))
            noise=random.randint(-3,3)
            p[x,y]=(max(0,int(5+9*glow+noise)),max(0,int(31+60*glow+noise)),max(0,int(25+39*glow+noise)))
    d=ImageDraw.Draw(im,'RGBA')
    for i in range(16):
        x=random.randint(-100,w+100); y=random.randint(-100,h+100)
        d.ellipse((x-180,y-180,x+180,y+180),outline=(73,190,137,10),width=3)
    d.rectangle((20,20,w-20,h-20),outline=(*GOLD,90),width=3)
    d.rectangle((34,34,w-34,h-34),outline=(255,255,255,25),width=2)
    suits=[('♠',(255,255,255,22)),('♥',(255,93,126,24)),('♦',(255,93,126,20)),('♣',(255,255,255,18))]
    positions=[(.08,.12),(.88,.18),(.13,.82),(.86,.8)]
    for (s,c),(px,py) in zip(suits,positions):
        d.text((w*px,h*py),s,font=font(int(min(w,h)*.13)),anchor='mm',fill=c)
    if cover:
        d.ellipse((w*.5-170,h*.5-170,w*.5+170,h*.5+170),outline=(*GOLD,70),width=4)
        d.ellipse((w*.5-150,h*.5-150,w*.5+150,h*.5+150),outline=(255,255,255,35),width=2)
    return im

def make_logo():
    im=Image.new('RGB',(1024,1024),NAVY); d=ImageDraw.Draw(im)
    d.rounded_rectangle((24,24,1000,1000),radius=190,fill=(7,31,49),outline=GOLD,width=8)
    d.ellipse((120,115,904,899),fill=(9,73,50),outline=(255,255,255,28),width=3)
    d.text((512,220),'♠',font=font(170),anchor='mm',fill=(255,255,255))
    d.text((512,655),'ДУРАК',font=font(112),anchor='mm',fill=GOLD,stroke_width=2,stroke_fill=(74,47,14))
    rounded_card(d,(315,350,480,590),back=True,radius=22)
    rounded_card(d,(545,350,710,590),back=True,radius=22)
    d.text((512,860),'КАРТОЧНЫЙ СТОЛ',font=font(30,False),anchor='mm',fill=(199,235,218))
    im.save(OUT/'logo.png',optimize=True)

def make_cover():
    im=felt((1024,576),True); d=ImageDraw.Draw(im,'RGBA')
    d.rounded_rectangle((65,62,959,514),radius=28,fill=(3,25,18,92),outline=(*GOLD,160),width=3)
    d.text((512,190),'ДУРАК',font=font(104),anchor='mm',fill=GOLD,stroke_width=2,stroke_fill=(60,40,12))
    d.text((512,278),'КАРТОЧНЫЙ СТОЛ В DISCORD',font=font(30,False),anchor='mm',fill=(222,246,233))
    rounded_card(d,(270,335,430,555),back=True,radius=18)
    rounded_card(d,(594,335,754,555),back=True,radius=18)
    im.save(OUT/'cover.png',optimize=True)

def make_background():
    felt((1024,576),False).save(OUT/'background.png',optimize=True)

make_logo(); make_cover(); make_background()
print('\n'.join(str(p) for p in sorted(OUT.glob('*.png'))))
