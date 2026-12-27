# builds index.html (kept simple: one template, project data below)
N='https://www.hamsterhub.co/nest/project/#'; P='https://www.hamsterhub.co/nest/p/'
W=[('btb','Beyond The Board','แอ็กชันวางแผน ธีมหมากรุก','C',N+'beyond-the-board-c130dfbd'),
('cs','Command Select','ยิงมุมมองบุคคลที่หนึ่ง','เจ, พีพี',N+'command-select-c13071ea'),
('ls','Last Sound','เอาตัวรอดจากฝูงศัตรู','โจม, Tin',N+'last-sound-c1309dfb'),
('nonex','PROJECT NONE X','วางแผนการรบ (RTS)','Papie, โกเท็น, Jin, เฟิส',P+'projectnonex-4f0340d6'),
('nerv','NERVYRA','เกมเนื้อเรื่อง','นานา, พลอย, ยูริ',N+'nervyra-lost-in-memories-c130ccf1'),
('slash','RE//SLASH','แอ็กชันฟันดาบ','Dinsow, Phoom, Pete, ซี',P+'re-slash-4f033c19'),
('rat','RATRUNNER','เกมเนื้อเรื่อง','Ken, Muftee, อันดา, Zaid',N+'ratrunner-c130a0dc'),
('room','RoomRun','วิ่งจริง ตัวละครวิ่งตาม','ป้อง, thun, เอ้',N+'roomrun-c130b87e'),
('save','Save The (real)World','เกมบนเว็บ','Pun, กร, อัด, ปลื้ม',N+'save-the-real-world-c130c8ab'),
('story','Stories Unfold','ไขปริศนาในโลกกระดาษ','เป๊ป, ทรอย',P+'stories-unfold-98757599'),
('cati','Cati','สัตว์เลี้ยงบนหน้าจอมือถือ','ดุล, โอม, เดียร์',N+'cati-c130cc15'),
('frost','Frostbite Frontline','สงครามหิมะบน Roblox','กุนซือ, น้ำมนต์',N+'frostbite-frontline-f69ee9c7')]
def tile(w):
  k,t,g,b,u=w
  return f'<li><a class="tl" href="{u}" target="_blank" rel="noopener"><span class="fr"><video data-src="img/v/{k}.mp4" poster="img/v/{k}.webp" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video></span><span class="ge">{g}</span><b>{t}</b><small>{b}</small></a></li>'
C=[('3 วัน','ออกแบบ','สร้างเกมที่แตกต่าง'),('2 วัน','ระบบ','สร้าง Mechanic ไม่ Slop'),('2 วัน','ฉาก','สร้างฉากสวย ๆ เล่นแล้วสนุก'),
('3 วัน','เอฟเฟกต์','สร้างกราฟฟิคเท่ ๆ เพื่อนอ้าปากค้าง'),('2 วัน','ให้เพื่อนเล่น','ให้พ่อแม่พี่น้องเพื่อนข้างบ้านมาเล่นกัน'),('วันสุดท้าย','อัปโหลด','อัปโหลดผลงานให้คนอื่นมาว้าวด้วยกัน')]
cards=''.join(f'<li class="sp{" on" if i==0 else ""}"><span class="ph"><canvas data-m="{i}" role="img" aria-label="เกมในขั้น{t}"></canvas>{"<em>เล่นได้แล้ว!</em>" if i==5 else ""}</span><b class="no">{i+1}</b><h3>{t}</h3><p>{x}</p><small>{d if i==5 else "ใช้เวลา "+d}</small></li>' for i,(d,t,x) in enumerate(C))
# official YouTube uploads only: (id, name). Nothing is copied into this repo, images and clips stream from YouTube
Y='https://i.ytimg.com/vi/'
reel=''.join(f'<div class="sc" data-k="{k}"><div class="yt"></div></div>' for k in range(4))
V=[('MUV5dqaumHE','Elden Ring'),('uHGShqcAHlQ','Zelda: Tears of the Kingdom'),('rTNfgIAi3pY','Ghost of Tsushima'),('6XGeJwsUP9c','Hollow Knight: Silksong'),('Dw_oH5oiUSE','Red Dead Redemption 2'),
('rzGoNlmLxDE','Persona 5 Royal'),('wGQHQc_3ycE','Super Mario Odyssey'),('kXZoKdr-xeo','Lies of P'),('N-xHcvug3WI','GTA V'),('K0u_kAWLJOA','God of War'),
('rXMX4YJ7Lks','Sekiro'),('jLuJbSjo7NA','Minecraft'),('wcLayGm_pM4','Oxygen Not Included'),('ot7uXNQskhs','Stardew Valley'),('Bz8l935Bv0Y','Hades'),
('lMdsrZ1otlA','Genshin Impact'),('IhhjcB2ZjIM','VALORANT'),('N5B-GlawugI','Cuphead'),('0YKjFoGxbec','Among Us'),('4uP2MyUL49s','Stray')]
# who owns each game; every clip or picture on the page is credited from this table
O={'Elden Ring':'FromSoftware / Bandai Namco Entertainment','Zelda: Tears of the Kingdom':'Nintendo','Ghost of Tsushima':'Sucker Punch Productions / Sony Interactive Entertainment','Hollow Knight: Silksong':'Team Cherry','Red Dead Redemption 2':'Rockstar Games',
'Persona 5 Royal':'ATLUS / SEGA','Super Mario Odyssey':'Nintendo','Lies of P':'NEOWIZ','GTA V':'Rockstar Games','God of War':'Santa Monica Studio / Sony Interactive Entertainment','Sekiro':'FromSoftware / Activision','Minecraft':'Mojang Studios',
'Oxygen Not Included':'Klei Entertainment','Stardew Valley':'ConcernedApe','Hades':'Supergiant Games','Genshin Impact':'HoYoverse','VALORANT':'Riot Games','Cuphead':'Studio MDHR','Among Us':'Innersloth','Stray':'BlueTwelve Studio / Annapurna Interactive',
'TFT':'Riot Games','Golden Spatula':'Riot Games','Limbus Company':'Project Moon'}
yt=lambda v,n,f,c='',x='':f'<button type="button" class="yb {c}" data-yt="{v}" data-n="{n}" data-o="{O[n]}" aria-label="ดูคลิป {n}"{x}><img src="{Y}{v}/{f}.jpg" alt="" loading="lazy"></button>'
cov=''.join(yt(v,n,'hqdefault',x=f' style="--i:{i}"') for i,(v,n) in enumerate(V))
T=[('liNLLx874g4','TFT','hq2',18,56),('ZNR_pzTNAQk','Limbus Company','hqdefault',1,50),('MmB9b5njVbA','Minecraft','hq2',1,54)]
tri=''.join(f'<div class="tv t{k+1}" data-v="{v}" data-s="{a}" data-e="{b}"><div class="yt"></div>'+yt(v,n,f)+f'<small class="cr">{n} © {O[n]}</small></div>' for k,(v,n,f,a,b) in enumerate(T))
H=dict(H1=('liNLLx874g4','TFT','hq2',36,56),H2=('ZNR_pzTNAQk','Limbus Company','hq2',1,50),H3=('LzSdDHq8Lr8','Golden Spatula','hq2',31,60),H5=('wcLayGm_pM4','Oxygen Not Included','hq1',0,43))
hl={k:f'<figure><div class="tv hv{" lc" if n[0]=="L" else ""}" data-v="{v}" data-s="{a}" data-e="{b}"><div class="yt"></div>'+yt(v,n,f).replace('loading="lazy"','fetchpriority="high"' if k=='H1' else '')+f'</div><figcaption><b>{n}</b> © {O[n]}</figcaption></figure>' for k,(v,n,f,a,b) in H.items()}
allv={**{n:v for v,n in V},**{x[1]:x[0] for x in H.values()},'Golden Spatula':'LzSdDHq8Lr8'}
credits=' '.join(f'<a href="https://www.youtube.com/watch?v={allv[n]}" target="_blank" rel="noopener">{n} © {o}</a>' for n,o in O.items())
LINE='https://page.line.me/jkm4247u?openQrModal=true'
run=lambda l:''.join(f'<img src="img/s/{n}.webp" alt="" style="--i:{i};--h:{h}">' for i,(n,h) in enumerate(l))
run1=run([('heavy',1.3),('archer',.95),('knight',1),('archer',.95),('knight',1)])+'<b></b>'+run([('slime',1),('runner',.7),('runner',.75)])
run2=run([('knight',1),('archer',.95),('heavy',1.2)])+'<b></b>'+run([('tv',1.6),('slime',1.1)])
html=open('src.html').read()
for k,v in dict(CREDITS=credits,**hl,CARDS=cards,REEL=reel,COVERS=cov,TRI=tri,ROW1=''.join(map(tile,W)),LINE=LINE,RUN1=run1,RUN2=run2).items(): html=html.replace('{{'+k+'}}',v)
assert '{{' not in html
open('index.html','w').write(html);print(len(html))
