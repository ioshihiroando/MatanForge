from pathlib import Path
from playwright.sync_api import sync_playwright
P=Path(__file__).parent
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':900});page.set_default_timeout(6000)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'Matan Forge render:' in m.text else None)
    page.evaluate('''()=>{let m={};Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>m[k]??null,setItem:(k,v)=>m[k]=String(v)}})}''')
    page.set_content((P.parent/'Matan-Forge.html').read_text())
    assert page.locator('.mode-card.motion-rise').count()==2
    page.locator('[data-act=begin]').click()
    assert page.locator('.axiom-caption.motion-rise').count()==1
    page.locator('[data-act=axiom-arrival-next]').click()
    assert page.locator('.axiom-caption > p.motion-line').count()==1
    assert page.locator('.axiom-cast .motion-listener').count()==1
    [page.locator('[data-act=axiom-arrival-next]').click() for _ in range(3)]
    assert page.locator('.world-main').is_visible()
    page.evaluate('open("map")');assert page.locator('.map-node.motion-node').count()>0
    page.evaluate('close()');assert page.locator('.loc-label.motion-rise').count()==1
    page.evaluate('open("book")');assert page.locator('.book-page.motion-leaf').count()==1
    page.evaluate('close()');page.evaluate('startLesson("statement")');assert page.locator('.lesson-paper.motion-leaf').count()==1
    page.locator('[data-act=lesson-next]').click();assert page.locator('.lesson-paper.motion-leaf').count()==1
    page.evaluate('render()');assert page.locator('.lesson-paper.motion-leaf').count()==0
    page.evaluate('close();s.learning=null;s.certified=TOPICS.map(t=>t.id);s.room="boss";startBattle(s,room().foe);render()')
    assert page.locator('.challenge-title.motion-rise').count()==1
    assert page.locator('.task-question').is_visible()
    page.evaluate('render()');assert page.locator('.challenge-title.motion-rise').count()==0
    page.evaluate('s.motion=false;render();s.motion=true;render()')
    # Disable all motion mid-transition. The stage must remain visible and interactive.
    page.add_style_tag(content='*,*::before,*::after{animation-play-state:paused!important}')
    page.evaluate('s.battle=null;s.room="library";sceneStamp="";render()')
    assert page.evaluate('''()=>{let e=document.querySelector('.world-main');return e&&getComputedStyle(e,'::after').content==='none'&&getComputedStyle(e).opacity==='1'}''')
    for i in range(25):
        page.evaluate('sceneStamp="";render()');assert page.locator('.loc-label').is_visible()
        assert page.evaluate('''()=>Number(getComputedStyle(document.querySelector('.loc-label')).opacity)>=.8''')
    page.evaluate('s.motion=false;sceneStamp="";render()');assert page.locator('.motion-rise').count()==0
    page.evaluate('s.motion=true;handle("title");handle("study-mode")');assert page.locator('.study-leaf.motion-leaf').count()==1
    page.evaluate('studySelect("ac37");render()');assert page.locator('.study-leaf.motion-leaf').count()==1
    page.emulate_media(reduced_motion='reduce');page.evaluate('sceneStamp="";render()');assert page.locator('.motion-rise').count()==0
    assert not errors,errors
    print('PASS: semantic entrances, dialogue frames, map, codex, lesson, battle, academy, no replay on same state, 25 paused transitions, reduced motion',flush=True)
    browser.close()
