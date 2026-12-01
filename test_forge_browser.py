from pathlib import Path
from playwright.sync_api import sync_playwright
P=Path(__file__).parent
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':900});page.set_default_timeout(6000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    # File and network navigation are blocked by the test environment. Use a storage double.
    page.evaluate('''()=>{let m={};Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>m[k]??null,setItem:(k,v)=>m[k]=String(v)}})}''');page.set_content((P.parent/'Matan-Forge.html').read_text());page.wait_for_selector('[data-act=study-mode]');page.screenshot(path=str(P.parent/'menu.png'),animations='disabled')
    page.locator('[data-act=study-mode]').click();assert page.evaluate('mode')=='study';assert page.evaluate('s.certified.length')==0
    page.locator('[data-study-chapter="6"]').click();page.locator('#study-search').fill('Тейлор');print('search matches',page.locator('.study-row').count(),flush=True)
    page.locator('.study-row').first.click();topic=page.evaluate('topic');print('selected',topic,page.evaluate('topicBy(topic).title'),flush=True);assert page.evaluate('topicBy(topic).chapter')==6
    page.screenshot(path=str(P.parent/'academy.png'),animations='disabled');page.locator('[data-act=study-lesson]').click();assert page.evaluate('s.learning.id')==topic
    page.locator('[data-act=lesson-next]').click();page.locator('[data-experiment], [data-toggle-exp]').first.click();page.locator('[data-act=lesson-next]').click();page.screenshot(path=str(P.parent/'lesson.png'),animations='disabled');page.locator('[data-act=lesson-next]').click()
    # Verify an incorrect answer is replaced by a distinct question.
    old=page.evaluate('lessonQuestion(s.learning)[0]'); wrong=page.evaluate('(lessonQuestion(s.learning)[2]+1)%lessonQuestion(s.learning)[1].length'); page.locator(f'[data-lesson-answer="{wrong}"]').click(); assert page.evaluate('lessonQuestion(s.learning)[0]')!=old
    # complete checks via UI, then task validator for constructed formats
    for _ in range(2):
        idx=page.evaluate('()=>lessonQuestion(s.learning)[2]');page.locator(f'[data-lesson-answer="{idx}"]').click()
    page.evaluate('''()=>{let b=s.learning.practice,q=taskBy(b.task);if(q.kind==='number')b.input=String(q.correct);else b.selected=q.correct;checkLessonPractice()}''');assert page.evaluate('s.learning.passed');page.locator('[data-act=lesson-done]').click();assert page.evaluate('s.certified.length')==1
    page.locator('[data-act=study-practice]').click();assert page.evaluate('s.puzzle.mode')=='review';hp=page.evaluate('s.hp');old_task=page.evaluate('s.puzzle.task');page.evaluate('''()=>{let b=s.puzzle,q=taskBy(b.task);if(q.kind==='number')b.input='99999';else b.selected=[999];submitActive()}''');assert page.evaluate('s.hp')==hp;page.locator('[data-act=retry]').click();assert page.evaluate('s.puzzle.task')!=old_task
    page.evaluate('''()=>{let b=s.puzzle,q=taskBy(b.task);if(q.kind==='number')b.input=String(q.correct);else b.selected=q.correct;submitActive()}''');assert page.evaluate('s.puzzle.status')=='solved';page.locator('[data-act=study-next]').click();assert page.evaluate('s.puzzle.status')=='solve';page.locator('[data-act=cancel-puzzle]').click()
    page.locator('[data-act=title]').first.click();page.locator('[data-act=begin]').click();assert page.evaluate('mode')=='campaign' and page.evaluate('s.certified.length')==0;[page.locator('[data-act=axiom-arrival-next]').click() for _ in range(4)]
    page.evaluate('''()=>{s.certified=TOPICS.map(t=>t.id);s.room='extra_clockFalcon';startBattle(s,room().foe);render()}''');assert page.locator('.task-question').is_visible();page.screenshot(path=str(P.parent/'battle.png'),animations='disabled')
    assert page.evaluate('heroPose()')=='hero';page.evaluate('''()=>{let b=s.battle,q=taskBy(b.task);if(q.kind==='number')b.input=String(q.correct);else b.selected=q.correct;submitActive()}''');assert page.evaluate('s.battle.status')=='open'
    page.locator('[data-act=attack-spell]').click();assert page.locator('.forge-fx').count()==1;page.wait_for_timeout(550);page.screenshot(path=str(P.parent/'attack.png'));page.wait_for_function('!animating');assert page.evaluate('s.battle.status')=='solve'
    page.evaluate('''()=>{let b=s.battle,q=taskBy(b.task);if(q.kind==='number')b.input='9999';else b.selected=[999];submitActive()}''');assert page.locator('.motion-fly.anim-enemy').count()==1;page.wait_for_function('!animating');assert page.evaluate('s.battle.status')=='failed';page.locator('[data-act=title]').first.click();page.locator('[data-act=study-mode]').click();assert page.evaluate('s.certified.length')==1
    page.evaluate('''()=>{modeStates={};mode='campaign';s=stateFor('campaign');view='title';modal=null;render()}''');page.locator('[data-act=study-mode]').click();assert page.evaluate('s.certified.length')==1
    page.locator('[data-act=title]').first.click();page.locator('[data-act=begin]').click();assert page.evaluate('s.battle.status')=='failed' and page.evaluate('s.certified.length')==62
    # mobile checks
    page.locator('[data-act=title]').first.click();page.set_viewport_size({'width':390,'height':844});page.screenshot(path=str(P.parent/'mobile-menu.png'),animations='disabled');page.locator('[data-act=study-mode]').click();assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');page.screenshot(path=str(P.parent/'mobile-academy.png'),animations='disabled');print('PASS: both modes, direct advanced lesson, independent practice, battle animation, reload and mobile layout',errors,flush=True);assert not errors,errors
    browser.close()
