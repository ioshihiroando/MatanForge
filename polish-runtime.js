/* Independent review bank. The current question is saved, so rendering cannot change it. */
function lessonBank(id){return [...LESSONS[id].checks,EXTRA_CHECKS[id]].filter(Boolean);}
function pickLessonCheck(l,avoid=-1){
  const pool=lessonBank(l.id), done=l.checksDone||[], history=(s.checkHistory||={}), stats=(history[l.id]||={});
  const candidates=pool.map((_,i)=>i).filter(i=>!done.includes(i)&&i!==avoid);
  if(!candidates.length)throw Error('No independent check for '+l.id);
  candidates.sort((a,b)=>(stats[a]||0)-(stats[b]||0)||a-b);
  l.checkCurrent=candidates[0];stats[l.checkCurrent]=(stats[l.checkCurrent]||0)+1;return pool[l.checkCurrent];
}
function lessonQuestion(l){let pool=lessonBank(l.id);if(l.passed||l.practice)return pool[0];if(!Number.isInteger(l.checkCurrent)||!pool[l.checkCurrent]||(l.checksDone||[]).includes(l.checkCurrent))return pickLessonCheck(l);return pool[l.checkCurrent];}
function reviewTask(s,skill,avoid=null,preferNovel=false){
  const pool=TASKS.filter(q=>q.skill===skill&&q.id!==avoid);
  if(!pool.length)return taskBy(avoid);
  const fresh=pool.filter(q=>!s.records[q.id]?.attempts);
  let candidates=fresh.length?fresh:pool;
  if(preferNovel){let custom=candidates.filter(q=>q.id.startsWith('artisan_'));if(custom.length)candidates=custom;else{let deeper=candidates.filter(q=>['number','multi','order','match','construct'].includes(q.kind));if(deeper.length)candidates=deeper;}}
  return chooseTask(s,candidates.map(q=>q.id),avoid);
}
function practiceState(q,hints=0){return {task:q.id,status:'solve',selected:[],input:'',hints,feedback:null};}
function lessonRecall(t){const info=RECALL_FOCUS[t.id];if(!info)return '';let prev=topicBy(info[0]),learned=s.certified.includes(prev.id);return `<aside class="recall-strip"><div class="recall-mark">↶</div><div><span>${learned?'ВОЗВРАЩАЕМ ЗНАНИЕ':'ПРЕДВАРИТЕЛЬНАЯ ОСНОВА'}</span><b>${esc(prev.title)}</b><p>${esc(prev.summary)}</p></div></aside>`;}
function observationArt(id,k){
 const ink='#33576a',gold='#98703b',red='#a24d35';
 const line=(x,y,x2,y2,c=ink,w=1.6)=>`<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}"/>`;
 const circle=(x,y,r=4,c=ink)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
 const label=(x,y,t)=>`<text x="${x}" y="${y}" font-size="11" fill="#5a432a">${esc(t)}</text>`;
 const svg=(html,title)=>`<svg class="observation-diagram" viewBox="0 0 360 138" role="img" aria-label="${esc(title)}">${html}</svg>`;
 if(id==='ac01'){let [x,y]=[[2,1],[-1,2],[-2,-1]][k];return svg(line(65,70,295,70,gold)+line(180,7,180,132,gold)+line(180,70,180+28*x,70-28*y,ink,3)+circle(180+28*x,70-28*y,5,red)+label(299,74,'Re')+label(185,13,'Im')+label(12,18,'Поворот на '+90*k+'°'),'Комплексная плоскость');}
 if(id==='ac02'){let n=[2,3,6][k],a=Array.from({length:n},(_,i)=>{let x=180+55*Math.cos(i*2*Math.PI/n),y=69-55*Math.sin(i*2*Math.PI/n);return line(180,69,x,y,gold)+circle(x,y,5,red)}).join('');return svg(`<circle cx="180" cy="69" r="55" stroke="${ink}" fill="none"/>`+line(103,69,257,69,gold)+line(180,5,180,132,gold)+a+label(10,20,'n = '+n)+label(10,38,'шаг 2π/n'),'Корни единицы');}
 if(id==='ac05'){let n=[1,4,20][k],x=v=>180+135*(v-1);return svg(line(24,93,336,93,gold)+line(x(1-1/n),58,x(1+1/n),58,ink,5)+circle(x(1-1/n),58,5)+circle(x(1+1/n),58,5)+line(180,20,180,100,red)+label(168,115,'1')+label(28,114,'0')+label(309,114,'2')+label(12,18,'Iₙ, n = '+n),'Вложенные отрезки');}
 if(id==='ac06'){let n=[2,5,100][k],x=v=>30+300*v;return svg(line(30,75,330,75,gold,2)+line(x(1/n),75,330,75,ink,9)+`<circle cx="${x(1/n)}" cy="75" r="5" fill="#f2e3c3" stroke="${ink}"/>`+label(28,98,'0')+label(322,98,'1')+label(35,29,'не покрыто')+line(30,40,x(1/n),40,red,2)+label(240,29,'покрыто'),'Пробел у нуля в конечном подпокрытии');}
 if(id==='ac10'||id==='ac14'){let ns=id==='ac10'?[2,10,100]:[2,10,100],n=ns[k];let y=v=>69-v*105;let width=300;return svg(line(28,69,332,69,gold)+`<rect x="28" y="${y(1/n)}" width="${width}" height="${210/n}" fill="#557a8b33" stroke="${ink}" stroke-dasharray="5 4"/>`+Array.from({length:12},(_,i)=>circle(32+25*i,y(id==='ac10'?Math.cos(n+i)/(n+i):1/(n+i)),3,ink)).join('')+label(14,15,'Хвост от n = '+n)+label(282,64,'0'),'Полоса значений хвоста');}
 if(id==='ac15'){let d=[.5,.1,.01][k],X=v=>180+132*(v-2),Y=v=>69-40*(v-3);return svg(line(20,69,340,69,gold)+line(180,7,180,131,gold)+`<rect x="${X(2-d)}" y="${Y(3+2*d)}" width="${264*d}" height="${160*d}" fill="#85a69a33" stroke="${ink}" stroke-dasharray="3 3"/>`+line(X(1.3),Y(1.6),X(2.7),Y(4.4),ink,2.4)+circle(180,69,5,red)+label(190,63,'(2,3)')+label(10,17,'δ = '+d),'Управление точностью');}
 if(id==='ac21'){let h=[1,2,3][k],Y=v=>112-v*28;return svg(line(24,112,335,112,gold)+line(180,5,180,125,gold)+line(35,Y(1),325,Y(3),ink,2)+`<circle cx="180" cy="${Y(2)}" r="5" stroke="${ink}" fill="#f5e8cb"/>`+circle(180,Y(h),5,red)+label(190,Y(h)-6,'f(0) = '+h)+label(12,15,'предел = 2'),'Высота центральной плиты');}
 if(id==='ac23'){let a=[1.5,1.5,1.625][k],b=[2,1.75,1.75][k],x=v=>40+280*(v-1);return svg(line(40,76,320,76,gold)+line(x(a),76,x(b),76,ink,7)+circle(x(a),76,6,red)+circle(x(b),76,6,'#387657')+label(x(a)-10,100,String(a))+label(x(b)-10,100,String(b))+label(20,25,'корень остаётся в выделенном отрезке'),'Дихотомия');}
 if(id==='ac27'){let h=[.5,.1,.01][k];let exact=4*h+h*h,approx=4*h;return svg(label(10,18,'Δf = '+exact.toFixed(4))+`<rect x="10" y="28" width="${Math.min(330,330*exact/2.25)}" height="18" fill="${ink}"/>`+label(10,70,'df = '+approx.toFixed(4))+`<rect x="10" y="80" width="${Math.min(330,330*approx/2.25)}" height="18" fill="${gold}"/>`+label(10,124,'ошибка = '+(h*h).toFixed(4)),'Точное и линейное приращения');}
 if(id==='ac32'||id==='ac33'||id==='ac36'||id==='ac37'){let fun=id==='ac32'?x=>x*(2-x):id==='ac37'?x=>Math.exp(x):x=>x*x,range=id==='ac37'?[-.6,.6]:id==='ac33'?[1,3]:[0,2],ymax=id==='ac32'?1.2:id==='ac37'?2: id==='ac33'?10:4.5,X=x=>32+(x-range[0])/(range[1]-range[0])*300,Y=y=>120-y/ymax*105;let plot=f=>Array.from({length:80},(_,i)=>{let x=range[0]+(range[1]-range[0])*i/79;return `${i?'L':'M'}${X(x).toFixed(2)} ${Y(f(x)).toFixed(2)}`}).join(' ');let x=id==='ac37'?[.5,.1,.01][k]:id==='ac36'?[.5,1,1.5][k]:id==='ac32'?k:1+k;return svg(line(32,120,332,120,gold)+line(32,8,32,120,gold)+`<path d="${plot(fun)}" fill="none" stroke="${ink}" stroke-width="2.5"/>`+(id==='ac37'?`<path d="${plot(x=>1+x+x*x/2)}" fill="none" stroke="${red}" stroke-width="2" stroke-dasharray="4 3"/>`:line(X(range[0]),Y(fun(range[0])),X(range[1]),Y(fun(range[1])),red,1.8))+circle(X(x),Y(fun(x)),5,red)+label(12,10,id==='ac37'?'eˣ и P₂':'График и хорда'),'Сравнение графиков');}
 return '';
}
