from pathlib import Path
from playwright.sync_api import sync_playwright
import json
P=Path(__file__).parent
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':900},accept_downloads=True);page.set_default_timeout(7000)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'Matan Forge render:' in m.text else None)
    page.evaluate('''()=>{let m={};Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>m[k]??null,setItem:(k,v)=>m[k]=String(v)}})}''')
    page.set_content((P.parent/'Matan-Forge.html').read_text());page.locator('[data-act=begin]').click()
    page.locator('[data-act=axiom-arrival-next]').click();page.locator('[data-act=axiom-arrival-next]').click()
    assert page.locator('.axiom-speaker').inner_text()=='Вальтер';page.wait_for_function('document.querySelector(".axiom-other").naturalWidth>900')
    page.screenshot(path=str(P.parent/'prologue.png'),animations='disabled')
    page.locator('[data-act=axiom-prev]').click();assert page.locator('.axiom-speaker').inner_text()=='Лиор';[page.locator('[data-act=axiom-arrival-next]').click() for _ in range(3)]
    assert page.evaluate('s.room')=='library'
    page.evaluate('''()=>{s.room='garden';s.gold=30;modal='story';render()}''');page.screenshot(path=str(P.parent/'choice.png'),animations='disabled')
    page.locator('[data-act=axiom-choice-0]').click();assert page.evaluate('s.flags.secret && s.gold===20 && axiomState(s).trust["Рен"]===2');assert page.evaluate('axiomState(s).clues.length')==1
    page.evaluate('handle("axiom-choice-0")');assert page.evaluate('s.gold')==20
    page.locator('[data-act=close]').click();page.evaluate('''()=>{s.room='camp';mark(s,'camp');position=50;interact()}''');page.locator('[data-act=axiom-camp-done]').click();assert page.evaluate('axiomState(s).camp.includes(1)')
    page.evaluate('''()=>{s.inventory.push('compass');s.gold=50;render()}''');page.locator('[data-act=axiom-forge]').click();assert page.locator('[data-act=axiom-forge-compass]').is_disabled();page.evaluate('''()=>{TASKS.filter(q=>(topicBy(q.skill).chapter||1)===1).slice(0,3).forEach(q=>s.records[q.id]={independent:1,correct:1,attempts:1});render()}''');assert page.locator('[data-act=axiom-forge-compass]').is_enabled();page.screenshot(path=str(P.parent/'forge.png'),animations='disabled');page.locator('[data-act=axiom-forge-compass]').click();assert page.evaluate('s.gold===36 && s.relic==="compass" && axiomUpgraded(s,"compass")');assert page.locator('[data-act=axiom-forge-compass]').is_disabled();page.locator('[data-act=close]').click()
    page.locator('[data-act=axiom-chronicle]').click();assert page.locator('.axiom-clue').count()==1;page.screenshot(path=str(P.parent/'chronicle.png'),animations='disabled');page.locator('[data-act=close]').click()
    page.evaluate('''()=>{s.room='boss';cutIndex=0;modal='cut';render();handle('axiom-cut-next');handle('axiom-prev')}''');assert page.evaluate('cutIndex===0');page.locator('[data-act=axiom-cut-next]').click();assert page.locator('.axiom-speaker').inner_text()=='Лиор';page.evaluate('close()')
    page.evaluate('''()=>{s.room=REGIONS[5].bossRoom;mark(s,s.room);s.completed=true;view='ending';render()}''');assert page.locator('[data-act=axiom-end-council]').is_disabled()
    page.evaluate('''()=>{for(let c of [2,3]){s.room=ROOMS.find(r=>r.chapter===c&&r.type==='event').id;axiomChoose(s,c,1)}s.room=REGIONS[5].bossRoom;render()}''');assert page.locator('[data-act=axiom-end-council]').is_enabled();page.screenshot(path=str(P.parent/'final-choice.png'),animations='disabled');page.locator('[data-act=axiom-end-council]').click();assert page.evaluate('axiomState(s).ending')=='council';assert page.locator('.ending-card h2').inner_text()=='Суд над Печатью'
    assert page.evaluate('axiomState(loadState(JSON.stringify(s))).ending')=='council'
    # Exam, one actual task per exam question, no campaign mutations.
    page.locator('[data-act=title]').first.click();page.locator('[data-act=axiom-exam]').click();page.locator('[data-act=exam-new]').click();page.screenshot(path=str(P.parent/'exam.png'),animations='disabled');before=page.evaluate('JSON.stringify(s)')
    for i in range(24):
        q=page.evaluate('()=>{let x=getExam();return taskBy(x.ids[x.answers.length])}')
        if i==0:page.locator('[data-act=exam-skip]').click();continue
        if q['kind']=='number':page.locator('#exam-number').fill(str(q['correct']))
        else:
            for k in q['correct']:page.locator(f'[data-act=exam-pick-{k}]').click()
        page.locator('[data-act=exam-submit]').click()
    assert page.locator('.axiom-exam h3').inner_text()=='Результат: 23 / 24';assert page.evaluate('JSON.stringify(s)')==before
    page.screenshot(path=str(P.parent/'exam-results.png'),animations='disabled');page.locator('[data-act=close]').click()
    # Export and import actual JSON using file input and browser confirmation.
    page.locator('[data-act=settings]').click();page.locator('[data-act=export-progress]').wait_for()
    with page.expect_download() as dl:page.locator('[data-act=export-progress]').click()
    data=json.loads(Path(dl.value.path()).read_text());assert data['campaign']['axiom']['ending']=='council';assert len(data['exam']['answers'])==24
    page.on('dialog',lambda dialog:dialog.accept());page.evaluate('s.gold=0');page.locator('#progress-file').set_input_files({'name':'progress.json','mimeType':'application/json','buffer':json.dumps(data).encode()});page.wait_for_function('view==="title" && modal===null && s.gold>0');assert page.evaluate('getExam().answers.length===24');assert page.evaluate('axiomState(s).ending')=='council'
    page.set_viewport_size({'width':390,'height':844});page.locator('[data-act=axiom-exam]').click();assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');page.screenshot(path=str(P.parent/'mobile-exam.png'),animations='disabled');assert not errors,errors
    print('PASS: new character, dialogue frames, choices, camp, forge, three ending conditions, exam 23/24, export/import, mobile, no exceptions',flush=True)
    browser.close()
