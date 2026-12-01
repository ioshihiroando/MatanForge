from pathlib import Path
from playwright.sync_api import sync_playwright
P=Path(__file__).parent
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':900}); page.set_default_timeout(10000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    # Try real browser storage first. If file navigation is restricted, use the same test double as the existing suite.
    try:
        page.goto((P.parent/'Matan-Forge.html').as_uri());page.wait_for_selector('[data-act=study-mode]',timeout=2500)
        real_storage=page.evaluate('()=>{try{localStorage.setItem("forge-check","1");return localStorage.getItem("forge-check")==="1"}catch{return false}}')
    except Exception:
        real_storage=False
    if not real_storage:
        page.close();page=browser.new_page(viewport={'width':1440,'height':900});page.set_default_timeout(10000);page.on('pageerror',lambda e:errors.append(str(e)))
        page.evaluate('''()=>{let m={};Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>m[k]??null,setItem:(k,v)=>m[k]=String(v)}})}''');page.set_content((P.parent/'Matan-Forge.html').read_text());page.wait_for_selector('[data-act=study-mode]')
    print('Real file storage:',real_storage,flush=True)
    page.locator('[data-act=study-mode]').click()
    page.evaluate('studySelect("ac37");render()');page.locator('[data-act=study-lesson]').click();page.locator('[data-act=lesson-next]').click()
    page.locator('[data-experiment="1"]').click();page.wait_for_timeout(600);page.screenshot(path=str(P.parent/'experiment-polished.png'))
    page.locator('[data-act=lesson-next]').click();page.wait_for_timeout(600);page.screenshot(path=str(P.parent/'theory-polished.png'))
    page.locator('[data-act=lesson-next]').click();old=page.evaluate('lessonQuestion(s.learning)[0]');wrong=page.evaluate('(lessonQuestion(s.learning)[2]+1)%lessonQuestion(s.learning)[1].length');page.locator(f'[data-lesson-answer="{wrong}"]').click();assert page.evaluate('lessonQuestion(s.learning)[0]')!=old
    page.wait_for_timeout(450);page.screenshot(path=str(P.parent/'review-polished.png'))
    for _ in range(2):
        idx=page.evaluate('lessonQuestion(s.learning)[2]');page.locator(f'[data-lesson-answer="{idx}"]').click()
    old=page.evaluate('s.learning.practice.task');page.evaluate('''()=>{let p=s.learning.practice,q=taskBy(p.task);p.input='9999';if(q.kind==='number')p.input='9999';else p.selected=[999];checkLessonPractice()}''');page.locator('[data-act=lesson-practice-retry]').click();assert page.evaluate('s.learning.practice.task')!=old
    page.evaluate('''()=>{let p=s.learning.practice,q=taskBy(p.task);if(q.kind==='number')p.input=String(q.correct);else p.selected=q.correct;checkLessonPractice()}''');page.locator('[data-act=lesson-done]').click();assert page.evaluate('s.certified.includes("ac37")')
    page.locator('[data-act=title]').first.click();page.locator('[data-act=begin]').click();[page.locator('[data-act=axiom-arrival-next]').click() for _ in range(4)];page.evaluate('''()=>{s.certified=TOPICS.map(t=>t.id);s.room='boss';startBattle(s,room().foe);view='world';render()}''');page.wait_for_selector('.enemy-body');page.wait_for_function('document.querySelector(".hero-sprite .body").naturalWidth>1000&&document.querySelector(".enemy-body").naturalWidth>1000');page.wait_for_timeout(750);page.screenshot(path=str(P.parent/'battle-polished.png'));print('Hero & boss widths',page.locator('.hero-sprite .body').evaluate('e=>e.naturalWidth'),page.locator('.enemy-body').evaluate('e=>e.naturalWidth'),flush=True)
    assert not errors,errors
    print('PASS: new experiment, alternate question, alternate workshop task, high-resolution hero and boss',flush=True)
    browser.close()
