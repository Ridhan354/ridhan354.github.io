"""Browser checks. Requires Python Playwright and its Chromium browser.
Start python3 serve.py first, then run python3 tests/browser_smoke.py.
"""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = os.environ.get('PORTFOLIO_URL', 'http://localhost:5173')
ARTIFACTS = Path(__file__).resolve().parents[1] / 'artifacts'
ARTIFACTS.mkdir(exist_ok=True)


def check(condition, name):
    if not condition:
        raise AssertionError(name)
    print(f'PASS {name}', flush=True)


def reveal_all(page):
    for offset in range(0, page.evaluate('document.documentElement.scrollHeight'), 650):
        page.evaluate('(y) => scrollTo(0, y)', offset)
        page.wait_for_timeout(65)
    page.wait_for_timeout(750)
    page.evaluate('scrollTo(0, 0)')
    page.wait_for_timeout(100)


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=[
        '--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
        '--ignore-gpu-blocklist', '--enable-webgl', '--disable-gpu-sandbox'
    ])
    context = browser.new_context(viewport={'width': 1440, 'height': 1000}, reduced_motion='reduce', permissions=['clipboard-read', 'clipboard-write'])
    external = []
    def route_request(route):
        if route.request.url.startswith(URL):
            route.continue_()
        else:
            external.append(route.request.url)
            route.abort()
    context.route('**/*', route_request)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(URL, wait_until='networkidle')
    page.wait_for_function('Boolean(window.portfolioScene)')
    check(page.evaluate('!portfolioScene.controls.autoRotate'), '3D honors reduced motion')
    check(page.locator('#scene-host canvas').count() == 1, 'local WebGL model renders')
    page.locator('#scene-host').focus()
    before = page.evaluate('portfolioScene.camera.position.toArray()')
    page.keyboard.press('ArrowRight')
    check(page.evaluate('portfolioScene.camera.position.toArray()') != before, 'keyboard rotates 3D model')
    page.locator('#scene-reset').click()
    page.locator('#scene-wireframe').click()
    check(page.locator('#scene-wireframe').get_attribute('aria-pressed') == 'true', 'wireframe control toggles')
    check(page.evaluate('''() => {let found=false; portfolioScene.scene.traverse(n=>{if(n.isMesh && n.material.wireframe) found=true});return found;}'''), 'wireframe changes actual model materials')
    page.locator('#scene-wireframe').click()
    page.locator('#scene-motion').click()
    check(page.evaluate('portfolioScene.controls.autoRotate'), 'play control starts rotation')
    page.locator('#scene-motion').click()
    check(page.evaluate('!portfolioScene.controls.autoRotate'), 'pause control stops rotation')

    page.locator('[data-filter="automation"]').click()
    check(page.locator('.project-card:visible').count() == 1, 'project filter shows matching card')
    page.locator('[data-project="monitoring"]').click()
    check(page.locator('#project-dialog').is_visible(), 'project details open')
    check('Python' in page.locator('#dialog-body').inner_text(), 'project details show relevant CV content')
    page.keyboard.press('Escape')
    check(not page.locator('#project-dialog').is_visible(), 'Escape closes project details')
    check(page.evaluate('document.activeElement.dataset.project') == 'monitoring', 'dialog restores trigger focus')
    page.locator('[data-filter="all"]').click()
    check(page.locator('.project-card:visible').count() == 4, 'all-projects filter restores cards')
    page.locator('.timeline details:nth-child(2) summary').click()
    check(page.locator('.timeline details:nth-child(2)').get_attribute('open') is not None, 'experience accordion expands')

    check(page.locator('a[download], a[href$=".pdf"]').count() == 0, 'no CV download controls exist')
    check(context.request.get(URL + '/assets/CV_RIDHAN_NUR_FAUZIE.pdf').status == 404, 'CV PDF is not publicly served')
    page.locator('#copy-email').click()
    check(page.evaluate('navigator.clipboard.readText()') == 'nurfauzieridan@gmail.com', 'copy email writes correct address')

    overflow = []
    for lang in ['en', 'id']:
        if page.locator('html').get_attribute('lang') != lang:
            page.locator('#language').click()
        for width in [320, 360, 390, 650, 768, 1024, 1440]:
            page.set_viewport_size({'width': width, 'height': 900})
            page.wait_for_timeout(80)
            if page.evaluate('document.documentElement.scrollWidth > innerWidth'):
                overflow.append((lang, width))
    check(not overflow, f'EN/ID layout fits 7 widths: {overflow}')
    check('Fondasi' in page.locator('h1').inner_text(), 'Indonesian copy is applied')
    page.reload(wait_until='networkidle')
    check(page.locator('html').get_attribute('lang') == 'id', 'language preference survives reload')

    page.set_viewport_size({'width': 390, 'height': 844})
    page.locator('#menu-toggle').click()
    check(page.locator('#mobile-nav').is_visible(), 'mobile menu opens')
    page.keyboard.press('Escape')
    check(not page.locator('#mobile-nav').is_visible(), 'Escape closes mobile menu')
    page.locator('#menu-toggle').click()
    page.locator('#mobile-nav a[href="#work"]').click()
    check(not page.locator('#mobile-nav').is_visible(), 'mobile menu closes on navigation')
    page.locator('#language').click()
    page.locator('.explorer-step[data-phase="2"]').click()
    page.wait_for_function('window.explorerScene && explorerScene.serverUnits[0].position.z > 1')
    check(page.evaluate('explorerScene.door.rotation.y < -1'), 'explorer opens rack enclosure')
    check(page.evaluate('explorerScene.serverUnits[6].position.z > 1.5'), 'explorer separates server layers')
    page.locator('.explorer-step[data-phase="0"]').click()
    page.wait_for_timeout(100)
    page.set_viewport_size({'width': 1440, 'height': 1000})
    reveal_all(page)
    page.screenshot(path=str(ARTIFACTS / 'desktop.png'), full_page=True)
    page.screenshot(path=str(ARTIFACTS / 'hero.png'))
    page.set_viewport_size({'width': 390, 'height': 844})
    reveal_all(page)
    page.screenshot(path=str(ARTIFACTS / 'mobile.png'), full_page=True)
    check(not errors, f'no JavaScript exceptions: {errors}')
    check(not external, 'all site resources load locally, with external requests blocked')

    motion_context = browser.new_context(viewport={'width': 1440, 'height': 1000}, reduced_motion='no-preference')
    motion_page = motion_context.new_page()
    motion_page.bring_to_front()
    motion_page.on('pageerror', lambda error: errors.append(str(error)))
    motion_page.goto(URL, wait_until='networkidle')
    motion_page.wait_for_function('Boolean(window.immersiveExperience)')
    motion_page.evaluate('''() => { const e=document.querySelector('#system');scrollTo({top:e.getBoundingClientRect().top+scrollY+(e.offsetHeight-innerHeight)*.96,behavior:'instant'}); }''')
    motion_page.wait_for_function('window.explorerScene && explorerScene.serverUnits[0].position.z > 1')
    check(motion_page.evaluate('explorerScene.door.rotation.y < -1'), 'scroll opens the 3D enclosure')
    check(motion_page.evaluate('immersiveExperience.progress > .9'), 'scroll drives explorer progress')
    motion_page.wait_for_timeout(700)
    motion_page.screenshot(path=str(ARTIFACTS / 'explorer.png'))
    motion_page.locator('#home').scroll_into_view_if_needed()
    motion_page.mouse.move(400, 400)
    motion_page.wait_for_timeout(100)
    check(motion_page.locator('#cursor-ring').evaluate('e => e.classList.contains("visible")'), 'reactive cursor appears for mouse input')
    motion_page.locator('#effects-toggle').click()
    check(motion_page.locator('html').evaluate('e=>e.classList.contains("effects-paused")'), 'effects control disables ambient motion')
    check(motion_page.evaluate('!portfolioScene.controls.autoRotate'), 'effects control pauses hero rotation')
    check(not errors, f'immersive interactions have no JavaScript exceptions: {errors}')
    motion_context.close()

    fallback = context.new_page()
    fallback.add_init_script('HTMLCanvasElement.prototype.getContext = () => null;')
    fallback.goto(URL, wait_until='networkidle')
    check(fallback.locator('#scene-fallback').is_visible(), 'static illustration works without WebGL')
    fallback.locator('[data-filter="networking"]').click()
    check(fallback.locator('.project-card:visible').count() == 1, 'navigation and filtering survive WebGL failure')
    fallback.locator('[data-project="network"]').click()
    check(fallback.locator('#project-dialog').is_visible(), 'project dialog survives WebGL failure')
    browser.close()
    print('All browser checks passed.', flush=True)
