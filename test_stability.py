from pathlib import Path
from playwright.sync_api import sync_playwright
P=Path(__file__).parent
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':900});page.set_default_timeout(6000)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'Matan Forge render:' in m.text else None)
    page.evaluate('''()=>{let m={};Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>m[k]??null,setItem:(k,v)=>m[k]=String(v)}})}''')
    page.set_content((P.parent/'Matan-Forge.html').read_text());page.locator('[data-act=begin]').click();[page.locator('[data-act=axiom-arrival-next]').click() for _ in range(4)]
    assert page.locator('.world-main').is_visible()
    page.add_style_tag(content='*,*::before,*::after{animation-play-state:paused!important}')
    for i in range(25):
        page.evaluate('''()=>{sceneStamp='';render()}''')
        assert page.evaluate('''()=>{let e=document.querySelector('.world-main');return e&&getComputedStyle(e,'::after').content==='none'&&getComputedStyle(e).visibility==='visible'&&getComputedStyle(e).opacity==='1'}''')
        assert page.locator('.loc-label').is_visible()
    before=page.evaluate('JSON.stringify(s)');page.locator('[data-act=recover-scene]').first.click();assert page.evaluate('JSON.stringify(s)')==before
    page.wait_for_function('document.querySelector(".hero-sprite .body").naturalWidth>1000');page.screenshot(path=str(P.parent/'stable-scene.png'))
    page.evaluate('''()=>{s.certified=TOPICS.map(t=>t.id);s.room='boss';startBattle(s,room().foe);render()}''')
    assert page.locator('.task-question').is_visible();before=page.evaluate('JSON.stringify(s)');page.locator('[data-act=recover-scene]').first.click();assert page.evaluate('JSON.stringify(s)')==before
    page.evaluate('''()=>{let b=s.battle,q=taskBy(b.task);if(q.kind==='number')b.input=String(q.correct);else b.selected=q.correct;submitActive()}''');page.locator('[data-act=attack-spell]').click();page.wait_for_function('!animating');assert page.locator('.task-question').is_visible()
    page.locator('[data-act=title]').first.click();page.locator('[data-act=study-mode]').click();page.evaluate('studySelect("ac37");render()');page.locator('[data-act=study-lesson]').click();page.locator('[data-act=lesson-next]').click();before=page.evaluate('JSON.stringify(s)');page.evaluate('recoverScene()');assert page.evaluate('JSON.stringify(s)')==before;page.locator('[data-act=study-lesson]').click();assert page.evaluate('s.learning.page')==1
    assert not errors,errors
    print('PASS: 25 paused transitions, recovery preserves campaign/battle/lesson, attack completes, both modes, no errors',flush=True)
    browser.close()
