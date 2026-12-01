from pathlib import Path
import base64,json
p=Path(__file__).parent
assets={f.stem:'data:image/webp;base64,'+base64.b64encode(f.read_bytes()).decode() for f in (p/'assets').glob('*.webp')}
html=(p/'index.html').read_text().replace('<link rel="stylesheet" href="style.css">','<style>'+ (p/'style.css').read_text()+'</style>')
for i,n in enumerate(['content.js','lesson.js','campaign.js','academy.js','polish-data.js','engine.js','audio.js','forge.js','polish-runtime.js','axiom.js','exam.js','game.js']):
 html=html.replace(f'<script src="{n}"></script>','<script>'+('window.EMBEDDED_ASSETS='+json.dumps(assets)+';\n' if not i else '')+(p/n).read_text()+'</script>')
(p.parent/'Matan-Forge.html').write_text(html)
