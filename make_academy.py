import json, random
from pathlib import Path
from academy_data import rows
from PIL import Image
import numpy as np
P=Path(__file__).parent
# 4x3 isolated creatures. Chroma-key the green background and crop each independently.
# Sprite assets are already included. Optional regeneration if the original sheet is present.
if (P/'creatures-original.png').exists():
    im=Image.open(P/'creatures-original.png').convert('RGB')
    arts=['manuscript','gargoyle','islandTurtle','webSpider','spiralSnail','crystalSwarm','crystalMoth','mistWraith','mossGolem','jumpFox','clockFalcon','timeScorpion']
    w,h=im.size
    for i,name in enumerate(arts):
        col,row=i%4,i//4
        a=np.asarray(im.crop((round(col*w/4),round(row*h/3),round((col+1)*w/4),round((row+1)*h/3)))).astype('int16')
        r,g,b=a.transpose(2,0,1); excess=g-np.maximum(r,b); key=(g>115)&(excess>50)
        alpha=np.where(key,0,255).astype('uint8'); rgba=np.dstack([a.astype('uint8'),alpha]); out=Image.fromarray(rgba,'RGBA'); box=out.getbbox(); out=out.crop(box);out.save(P/'assets'/f'{name}.webp',quality=91)
# Source coverage per exam question, page numbers in PDFs, not original printed numbering.
refs={0:'МАИМАТАН, с. 1–3',1:'Лекции, с. 3–7; МАИМАТАН, с. 4–5',2:'Лекции, с. 8–9; МАИМАТАН, с. 6–8',3:'Лекции, с. 9–11; МАИМАТАН, с. 9–10',4:'Лекции, с. 12–17; МАИМАТАН, с. 8, 11–14',5:'Лекции, с. 18–19; МАИМАТАН, с. 16–17',6:'Лекции, с. 19–22; МАИМАТАН, с. 17–18',7:'Лекции, с. 15–16; МАИМАТАН, с. 15–16',8:'Лекции, с. 23–24; МАИМАТАН, с. 19–21',9:'Лекции, с. 24–25; МАИМАТАН, с. 21–25',10:'Лекции, с. 25–31; МАИМАТАН, с. 22–26, 28–29',11:'Лекции, с. 31–33; МАИМАТАН, с. 27–28',12:'Лекции, с. 34; МАИМАТАН, с. 30–31',13:'Лекции, с. 35; МАИМАТАН, с. 31',14:'Лекции, с. 34–37; МАИМАТАН, с. 34–37',15:'Лекции, с. 38–40; МАИМАТАН, с. 40–41',16:'Лекции, с. 36–38; МАИМАТАН, с. 32–33, 38–39',17:'Лекции, с. 41–42; МАИМАТАН, с. 42–43',18:'Лекции, с. 42–44; МАИМАТАН, с. 44–46',19:'Лекции, с. 44–45; МАИМАТАН, с. 47–48',20:'Лекции, с. 45; МАИМАТАН, с. 46, 48',21:'Лекции, с. 46–47; МАИМАТАН, с. 49–52',22:'Лекции, с. 47–49; МАИМАТАН, с. 53–55',23:'Лекции, с. 54–56; МАИМАТАН, с. 61–65',24:'Лекции, с. 50–53; МАИМАТАН, с. 56–60'}
# For all new topics, an interactive example card contrasts a prediction and its reason.
# For a subset, actual parameter-dependent simulations are defined in game.js.
experiments={}
newtopics=[]; lessons={}; tasks=[]; ids={}; bychapter={i:[] for i in range(1,7)}; rng=random.Random(826)
npcs={1:'Мастер Ида',2:'Тесса',3:'Рен',4:'Элиас · запись',5:'Мира',6:'Мастер Ида'}
for i,r in enumerate(rows):
    id=f'ac{i+1:02}'; c=r['c']; n=r['n']; ids.setdefault(n,[]).append(id);bychapter[c].append(id)
    newtopics.append(dict(id=id,chapter=c,exam=n,source=refs[n],title=r['title'],symbol=r['sym'],story=r['scene'],intuition=r['intuition'],definition=r['definition'],symbols=r['symbols'],theorem=r['theorem'],proof=r['proof'],example=r['example'],mistake=r['mistake'],summary=r['summary']))
    checks=[]
    for j,(question,choices,why) in enumerate(r['questions']):
        a=choices.split('|'); correct=a[0];rng.shuffle(a); ci=a.index(correct)
        if j<2: checks.append([question,a,ci,why]);continue
        tasks.append(dict(id=f'{id}q{j}',skill=id,chapter=c,kind='pick',title=r['title'],rule=question,objects=[dict(name=x,detail='',icon='page') for x in a],correct=[ci],why=why,hint=r['summary']))
    lessons[id]=dict(npc=npcs[c],scene=r['scene'],dialog='«'+r['intuition']+'»',observe='Прочитай ситуацию и сравни варианты. Выбери предположение, проверь объяснение, затем переходи к строгому обоснованию.',worked=r['example'],checks=checks)
    q,options,why=r['questions'][0];a=options.split('|');rng.shuffle(a);good=options.split('|')[0]
    experiments[id]=dict(question=q,buttons=a,results=[('Верно. ' if x==good else 'Сравни с верным вариантом: '+good+'. ')+why for x in a])
# Each added question is a distinct exercise, not a reskin of a quiz.
def q(n,j,kind,rule,opts,answer,why):
    skill=ids[n][j]; t=next(t for t in newtopics if t['id']==skill); d=dict(id=f'{skill}x{len(tasks)}',skill=skill,chapter=t['chapter'],kind=kind,title='Мастерская · '+t['title'],rule=rule,why=why,hint=t['summary'],correct=answer)
    if kind!='number':d['objects']=[dict(name=x,detail='',icon='page') for x in opts]
    tasks.append(d)
q(0,0,'number','Введи модуль комплексного числа −5+12i.',[],13,'√(25+144)=13.')
q(0,1,'multi','Отметь все корни z⁴=1.',['1','−1','i','−i','2','−2i'],[0,1,2,3],'Все четыре корня лежат на единичной окружности.')
q(1,1,'order','Восстанови доказательство принципа Архимеда.',['Найдём n∈ℕ, n>S−1.','Предположим ℕ ограниченным сверху, S=sup ℕ.','Получим n+1>S, противоречие.'],[1,0,2],'Сначала предположение, затем приближение к супремуму и противоречие.')
q(2,0,'order','Докажи единственность общей точки вложенных отрезков с длинами →0.',['Получаем |c−d|=0.','Пусть c,d принадлежат каждому Iₙ.','|c−d|≤bₙ−aₙ для всех n.','Длины стремятся к нулю.'],[1,2,3,0],'Сравниваем расстояние с каждой длиной и переходим к пределу.')
q(2,1,'multi','Отметь все предельные точки E={1/n, 2+1/n:n≥1}.',['0','1','2','3'],[0,2],'Две бесконечные ветви стремятся к 0 и 2.')
q(3,0,'multi','Отметь биекции ℝ→ℝ.',['x↦2x+1','x↦x²','x↦x³','x↦eˣ'],[0,2],'Линейная с ненулевым наклоном и куб — биекции.')
q(3,1,'order','Восстанови доказательство несчётности отрезка.',['Выберем Iₙ⊂Iₙ₋₁, исключая xₙ.','Предположим перечисление x₁,x₂,… .','Общая точка не равна ни одному xₙ.','По вложенным отрезкам существует общая точка.'],[1,0,3,2],'Исключаем каждую точку списка; общая точка противоречит полноте списка.')
q(4,0,'number','aₙ=3+2/n. При n>N и ε=0,2 найди наименьшее натуральное N.',[],10,'n>10 ⇒ 2/n<0,2; N=9 не подходит при n=10.')
q(4,1,'number','Вычисли lim (7n²−n)/(4n²+1).',[],1.75,'Делим на n²; 7/4=1,75.')
q(4,2,'multi','Отметь все бесконечно малые при n→∞.',['1/n','n/(n+1)','(−1)ⁿ/n','2⁻ⁿ'],[0,2,3],'Три последовательности стремятся к нулю.')
q(5,0,'order','Восстанови доказательство монотонной сходимости.',['S−ε<aₙ≤S при n≥N.','Возьмём ε>0.','По полноте существует S=sup{aₙ}.','Найдём a_N>S−ε по определению sup.'],[2,1,3,0],'Полнота, произвольная точность, выбор номера и монотонность.')
q(6,0,'number','Найди limsup aₙ, где a₂ₙ=4+1/n, a₂ₙ₋₁=−3+1/n.',[],4,'Чётные стремятся к 4, нечётные к −3.')
q(7,0,'order','Восстанови необходимость критерия Коши.',['|aₙ−aₘ|≤|aₙ−A|+|aₘ−A|<ε.','Выберем ε>0.','Выберем N для оценки ε/2.','Пусть n,m>N.'],[1,2,3,0],'Треугольник складывает две оценки.')
q(8,0,'number','f(x)=5x−1, x→2, ε=0,25. Введи наибольшее δ, обеспечивающее условие Коши.',[],.05,'|f(x)−9|=5|x−2|, δ=0,05.')
q(9,0,'number','Вычисли limₓ→₃ (x²−9)/(x−3).',[],6,'Сокращаем x−3, получаем x+3.')
q(10,0,'multi','Где существует конечный двусторонний предел при x→0?',['x·sin(1/x)','1/x','|x|/x','x²'],[0,3],'Зажатие и непрерывность; остальные имеют разные односторонние пределы.')
q(10,1,'order','Восстанови доказательство достаточности критерия Коши для функции.',['По полноте значения сходятся.','По условию любая последовательность f(xₙ) фундаментальна.','По Гейне предел существует.','Чередуя две последовательности, доказываем равенство пределов.'],[1,0,3,2],'Фундаментальность, сходимость, единственность общего предела, Гейне.')
q(10,2,'number','Вычисли lim sin(7x)/(4x) при x→0.',[],1.75,'7/4·sin(7x)/(7x)→7/4.')
q(11,0,'multi','Какие функции эквивалентны x при x→0?',['sin x','1−cos x','ln(1+x)','eˣ−1'],[0,2,3],'1−cos x~x²/2, остальные ~x.')
q(12,0,'number','f(x)=(x²−16)/(x−4) при x≠4. Каким f(4) устранить разрыв?',[],8,'После сокращения x+4 →8.')
q(13,0,'order','Собери доказательство непрерывности g∘f.',['Выберем δ по непрерывности f для η.','Получим |g(f(x))−g(f(a))|<ε.','Зададим ε>0.','Выберем η по непрерывности g в f(a).'],[2,3,0,1],'Требуемая точность передаётся от внешней функции к внутренней.')
q(14,0,'multi','Какие функции гарантированно имеют корень на [−1,1] по теореме Больцано?',['x³+0,5','x²+1','2x−1','sign x (sign 0=1)'],[0,2],'Нужны непрерывность и разные знаки на концах.')
q(14,1,'number','Найди максимум f(x)=4−x² на [−3,1].',[],4,'Максимум достигается в 0.')
q(15,0,'number','Для f(x)=3x на ℝ и ε=0,12 введи δ=ε/3.',[],.04,'Один допуск подходит для всех пар точек.')
q(16,0,'multi','Выбери области, на которых x² строго монотонна и имеет обратную.',['[0,2]','[−2,0]','[−2,2]','ℝ'],[0,1],'На каждой из двух ветвей функция строго монотонна.')
q(17,0,'number','f=x³, x=1, dx=0,02. Найди df.',[],.06,'df=3x²dx=0,06.')
q(18,0,'number','Найди f′(1) для f=(2x+1)³.',[],54,'3(2x+1)²·2=54.')
q(18,1,'number','Найди производную обратной к f(x)=x³ в точке y=27.',[],1/27,'x=3, f′(3)=27.')
q(19,0,'number','Найди коэффициент перед u″v‴ в пятой производной произведения.',[],10,'C(5,2)=10.')
q(20,0,'number','x=t³, y=t², t=1. Найди dy/dx.',[],2/3,'2t/(3t²)=2/3.')
q(21,0,'multi','Какие условия нужны для теоремы Ролля?',['Непрерывность на [a,b]','Дифференцируемость на (a,b)','f(a)=f(b)','f′(a)=f′(b)'],[0,1,2],'Равенство производных на концах не требуется.')
q(21,1,'number','Для f=x³ на [0,√3] найди положительную точку Лагранжа.',[],1,'Средний наклон равен 3; 3ξ²=3 ⇒ ξ=1.')
q(22,0,'number','Вычисли limₓ→₀ (e^(2x)−1)/x по Лопиталю.',[],2,'2e^(2x)→2.')
q(23,0,'multi','Для f=x³−12x выбери интервалы возрастания.',['(−∞,−2)','(−2,2)','(2,+∞)'],[0,2],'f′=3(x²−4)>0 вне [−2,2].')
q(23,1,'number','Найди наклон k асимптоты f=(3x²+2)/(x−1) при x→+∞.',[],3,'lim f(x)/x=3.')
q(24,0,'number','Вычисли limₓ→₀ (cos x−1)/x² по Тейлору.',[],-.5,'cos x=1−x²/2+o(x²).')
q(24,1,'number','Для eˣ при a=0, x=0,1, n=2 и M=2 найди границу остатка Лагранжа.',[],1/3000,'2·0,1³/6=1/3000.')
q(24,2,'number','Найди коэффициент x⁴ в разложении ln(1+x) при x→0.',[],-.25,'Чётный номер даёт отрицательный знак, −1/4.')
# Distinct enemy skill sets; each has its own new artwork and room.
creatures=[
(1,'manuscript','Оживший манускрипт','Библиотека чернил','Слова на страницах меняются прямо на глазах.','statement','neg','ink'),
(1,'gargoyle','Горгулья Архива','Каменный балкон','Один контрпример разрушит её печать.','quant','imp','stone'),
(2,'islandTurtle','Островная черепаха','Сад движущихся островов','На панцире целое королевство. Найди его точные границы.',ids[1][0],ids[1][1],'stone'),
(2,'webSpider','Ткач границ','Паутинный мост','Его сети соединяют множества и классы эквивалентности.',ids[2][0],ids[3][0],'web'),
(3,'spiralSnail','Спиральный моллюск','Колодец спиралей','Раковина сжимается, но всё ещё сопротивляется.',ids[4][1],ids[4][2],'stone'),
(3,'crystalSwarm','Хаотический дрейфун','Платформа осколков','Рассыпается на две подпоследовательности.',ids[6][0],ids[7][0],'swarm'),
(4,'crystalMoth','Хрустальная бабочка','Сад линз','С разных сторон летит к разным источникам.',ids[8][0],ids[10][0],'swift'),
(4,'mistWraith','Туманный страж','Облако миражей','Забирает искры, когда вычисление теряет точность.',ids[10][2],ids[11][0],'mist'),
(5,'mossGolem','Осколочный голем','Грот треснувших камней','Трещины закрываются при восстановлении непрерывности.',ids[12][0],ids[13][0],'stone'),
(5,'jumpFox','Лисица скачков','Тропа рыжих огней','Перепрыгивает через значения, которые обещала посетить.',ids[14][0],ids[15][0],'swift'),
(6,'clockFalcon','Часовой сокол','Верхняя часовая галерея','Скорость его крыльев зависит от производной.',ids[17][0],ids[18][0],'swift'),
(6,'timeScorpion','Скорпион экстремума','Зал кривых траекторий','Прячется за экстремумами и перегибами.',ids[23][0],ids[23][1],'web')]
foes={}; rooms=[]; edges=[]; required={};
# Add rooms off main routes; they provide safe learning hubs and optional encounters. New gate checks all regional exams before a boss.
for j,(c,art,name,loc,line,skill1,skill2,behavior) in enumerate(creatures):
    f='new_'+art; rid='extra_'+art; slots=([('gallery',35,13),('bridge',65,94)] if c==1 else [(f'c{c}r1',16,18),(f'c{c}r3',84,8)])
    anchor,x,y=slots[j%2];
    pool=lambda skill:[a['id'] for a in tasks if a['skill']==skill] # original topics fallback in JS
    phases=[dict(name='Первая печать',skill=skill1,tasks=pool(skill1),mechanic=line),dict(name='Вторая печать',skill=skill2,tasks=pool(skill2),mechanic='Разрушь печать самостоятельным решением.')]
    foes[f]=dict(name=name,art=art,attack=art,hurt=art,block=art,hp=48,phases=phases,chapter=c,behavior=behavior)
    rooms.append(dict(id=rid,chapter=c,name=loc,bg='region'+str(c-1),x=x,y=y,type='fight',icon='sword',foe=f,text=line,npc=name,line=line))
    edges.append([anchor,rid]);required[rid]=skill2
# 6 safe study rooms open from early nodes, to access long sequences without a boss-door marathon.
# actual study interaction is implemented separately.
for c in range(1,7):
    rid=f'academy{c}'; anchor='library' if c==1 else f'c{c}r1'
    rooms.append(dict(id=rid,chapter=c,name=['Обсерватория','Картографическая школа','Зал сходящихся ступеней','Лаборатория линз','Школа мостов','Башня теорем'][c-1],bg='region'+str(c-1),x=11,y=38 if c!=4 else 84,type='academy',icon='book',text='Здесь можно проходить уроки без риска потерять здоровье.',npc=npcs[c],line='Не торопись. Каждый закон сначала нужно понять, а уже потом применять.'))
    edges.append([anchor,rid])
# Source order: introductory old topics before their corresponding extended lessons, keeping all existing content.
# Important: base lessons on prerequisites come before old rooms using them.
order={1:['statement','quant','neg','connect','imp','equiv','order','proof']+bychapter[1],2:['c2t0','c2t1','c2t2']+bychapter[2],3:['c3t0','c3t1','c3t2']+bychapter[3],4:['c4t0','c4t1','c4t2']+bychapter[4],5:['c5t0','c5t1','c5t2']+bychapter[5],6:['c6t0','c6t1']+bychapter[6][:7]+['c6t2']+bychapter[6][7:]}
# Apply exact exam sequencing, with base introductory chapters inserted at natural points.
order[3]=['c3t0','c3t1']+bychapter[3][:4]+['c3t2']+bychapter[3][4:]
order[4]=['c4t0']+bychapter[4][:2]+['c4t1']+bychapter[4][2:4]+['c4t2']+bychapter[4][4:]
order[5]=['c5t0','c5t1']+bychapter[5][:2]+['c5t2']+bychapter[5][2:]
for c in range(1,7):required['boss' if c==1 else f'c{c}r6']=order[c][-1]
# Put the new lessons on normal route as well, not only behind final boss.
required.update({'bridge':'imp','stairs':'order','c2r3':ids[2][-1],'c3r3':ids[5][-1],'c4r3':ids[9][-1],'c5r3':ids[13][-1],'c6r3':ids[20][-1]})
D=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
js='/* University curriculum and original encounters. Generated from academy_data.py. */\n'
js+='const ACADEMY_TOPICS='+D(newtopics)+';\nconst EXAM_LINKS='+D(ids)+';\nconst ACADEMY_EXPERIMENTS='+D(experiments)+';\nconst EXAM_SOURCES='+D(refs)+';\n'
js+='TOPICS.push(...ACADEMY_TOPICS); Object.assign(LESSONS,'+D(lessons)+'); TASKS.push(...'+D(tasks)+');\n'
js+='const CURRICULUM_ORDER='+D(order)+'; const ORDER_IDS=Object.values(CURRICULUM_ORDER).flat(); TOPICS.sort((a,b)=>ORDER_IDS.indexOf(a.id)-ORDER_IDS.indexOf(b.id)); for(const c of REGIONS)c.topics=CURRICULUM_ORDER[c.id];\n'
js+='Object.assign(FOES,'+D(foes)+'); for(const f of Object.values(FOES))for(const p of f.phases)if(!p.tasks.length)p.tasks=TASKS.filter(q=>q.skill===p.skill).map(q=>q.id);\n'
js+='ROOMS.push(...'+D(rooms)+'); EDGES.push(...'+D(edges)+'); Object.assign(REQUIRED,'+D(required)+');\n'
# Bosses examine expanded material: 2 new phases per region (not only old 3).
js+='for(const c of REGIONS){let f=FOES[ROOMS.find(r=>r.id===c.bossRoom).foe];let extra=c.topics.filter(id=>id.startsWith("ac"));let chosen=[extra[Math.floor(extra.length/2)],extra[extra.length-1]].filter(Boolean);for(const skill of [...new Set(chosen)])f.phases.push({name:"Экзаменационная печать",skill,tasks:TASKS.filter(q=>q.skill===skill).map(q=>q.id),mechanic:"Обоснуй новый закон, прежде чем разрушить печать."});f.hp=f.phases.length*24;}\n'
# Program covers 24 exam entries. Additional source labels and exam tracking.
js+='function examProgress(s){return Object.entries(EXAM_LINKS).filter(([n])=>+n>0).map(([n,ids])=>({n:+n,ids,passed:ids.every(id=>s.certified.includes(id)),mastered:ids.every(id=>mastery(s,id).mastered)}));}\n'
js+='\n// Correspondence with two Academy mentors.\nfor(const id of ["ac05","ac06","ac07","ac08","ac13","ac14"]){const l=LESSONS[id];if(l){l.npc="Нильс";l.scene="В зеркале связи появляется архивариус Нильс. Он помогает прочитать запись об этом испытании. "+l.scene;}}\nfor(const id of ["ac15","ac16","ac17","ac18","ac19","ac20","ac25"]){const l=LESSONS[id];if(l){l.npc="Лина";l.scene="Лина отвечает из лаборатории через светящееся зеркало. "+l.scene;}}\nfor(const [id,npc,line] of [["academy2","Нильс","Я собрал старые доказательства Академии. Давай восстановим их по порядку."],["academy4","Лина","Не спеши подставлять число. Посмотрим, что происходит при приближении."]]){const r=ROOMS.find(x=>x.id===id);r.npc=npc;r.line=line;}\n'
(P/'academy.js').write_text(js)
print(len(newtopics),'new topics;',len(tasks),'new tasks;',len(rooms),'new rooms;',len(foes),'new opponents')
