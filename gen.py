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
C=[('3 วัน','ไอเดีย',['ลองเล่นเกม RTS แล้ววิเคราะห์กับเพื่อน','ออกแบบเกมของตัวเอง','วาดสตอรี่บอร์ด แล้วนำเสนอ']),
('2 วัน','ลองระบบ',['สอนตัวละครให้รู้ว่าควรทำอะไรตอนไหน','ทำระบบหลักให้เห็นว่าเกมเล่นยังไง']),
('2 วัน','สร้างฉาก',['เอาระบบมาเล่นในฉากเล็ก ๆ ดูว่าสนุกไหม','ทำด่านจริง']),
('3 วัน','เก็บรายละเอียด',['ใส่เอฟเฟกต์ให้รู้สึกว่าตีโดน','ทำปุ่ม หลอดเลือด และหน้าจอในเกม']),
('2 วัน','ให้คนอื่นลองเล่น',['คนเล่นรู้ไหมว่าต้องทำอะไร','เล่นแล้วสนุกไหม ติดตรงไหน แล้วกลับไปแก้']),
('วันสุดท้าย','ส่งเกม',['ส่งงานให้คนสอน','นำเสนอเกมของตัวเอง'])]
cards=''.join(f'<article class="ck{" on" if i==0 else ""}"><p class="dy">{d}</p><h3>{t}</h3><ul>'+''.join(f'<li>{x}</li>' for x in l)+'</ul></article>' for i,(d,t,l) in enumerate(C))
pins=''.join(f'<li style="left:{i*20}%"><button class="pin" type="button"><i></i><span>{t}</span></button></li>' for i,(d,t,l) in enumerate(C))
S=[('ตัวละครสู้เอง','หาเป้า เดินเข้าไป แล้วโจมตี'),('หาทางเดินเอง','มีกำแพงขวาง ก็เดินอ้อมได้'),('เก็บของมาสร้าง','แบ่งงานกันเก็บ แล้วเอาไปสร้างป้อม'),('วางแผนก่อนสู้','เลือกว่าใครตีใคร แล้วดูผล')]
tabs=''.join(f'<button class="sy" role="tab" type="button" aria-controls="syspanel" aria-selected="{"true" if i==0 else "false"}"><b>{a}</b><span>{b}</span></button>' for i,(a,b) in enumerate(S))
LINE='https://page.line.me/jkm4247u?openQrModal=true'
army=''.join(f'<img src="img/s/{n}.webp" alt="" style="--i:{i};--h:{h}">' for i,(n,h) in enumerate([('heavy',1.25),('archer',.95),('knight',1),('archer',.95),('knight',1),('knight',1)]))
foe=''.join(f'<img src="img/s/{n}.webp" alt="" style="--i:{i};--h:{h}">' for i,(n,h) in enumerate([('runner',.75),('slime',1.1),('tv',1.2)]))
html=open('src.html').read()
for k,v in dict(CARDS=cards,PINS=pins,TABS=tabs,ROW1=''.join(map(tile,W[:6])),ROW2=''.join(map(tile,W[6:])),LINE=LINE,ARMY=army,FOE=foe).items(): html=html.replace('{{'+k+'}}',v)
assert '{{' not in html
open('index.html','w').write(html);print(len(html))
