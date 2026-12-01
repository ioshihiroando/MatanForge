from pathlib import Path
import json
p=Path(__file__).parent
read=lambda n:[x.split('|') for x in (p/n).read_text().splitlines() if x.strip()]
checks={a:[b,[c,d,e],int(f),g] for a,b,c,d,e,f,g in read('checks.tsv')}
observations={a:dict(question=b,buttons=[c,e,g],results=[d,f,h]) for a,b,c,d,e,f,g,h in read('observations.txt')}
practice=[]
for skill,kind,rule,opts,key,why in read('practice.tsv'):
    practice.append(dict(id='artisan_'+skill,skill=skill,kind=kind,title='Новая грань',rule=rule,objects=[dict(name=x,detail='',icon='page') for x in opts.split(';')] if opts else [],correct=float(key) if kind=='number' else list(map(int,key.split(','))),why=why,hint='Вспомни определение и выпиши условие, которое требуется проверить.'))
js=lambda a:json.dumps(a,ensure_ascii=False,separators=(',',':'))
target=p/'polish-data.js'
marker='Object.assign(ACADEMY_EXPERIMENTS,NEW_OBSERVATIONS);'
old=target.read_text() if target.exists() else ''
tail=marker+old.split(marker,1)[1] if marker in old else ''
target.write_text('/* Содержательное повторение: отдельные наблюдения, проверки и практические задачи. */\nconst EXTRA_CHECKS='+js(checks)+';\nconst NEW_OBSERVATIONS='+js(observations)+';\nconst ARTISAN_TASKS='+js(practice)+';\n'+tail)
