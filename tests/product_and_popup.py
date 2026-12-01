"""Additional integration checks for Nextcloud, Zimbra, and animated dialogs."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=['--no-sandbox', '--disable-gpu-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'])
    page = browser.new_page(viewport={'width': 1440, 'height': 1000}, reduced_motion='no-preference')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto('http://localhost:5173', wait_until='networkidle')
    page.wait_for_function('Boolean(window.productExplorers)')
    order = page.locator('main > section').evaluate_all('sections => sections.map(s=>s.id)')
    assert order.index('nextcloud') == order.index('system') + 1
    assert order.index('zimbra') == order.index('nextcloud') + 1
    print('PASS Anatomy → Nextcloud → Zimbra section order', flush=True)
    page.evaluate('''()=>{const e=document.querySelector('#nextcloud');scrollTo({top:e.getBoundingClientRect().top+scrollY+(e.offsetHeight-innerHeight)*.5,behavior:'instant'})}''')
    page.wait_for_function('''()=>{const b=window.productExplorers?.nextcloud?.scene;const g=b?.scene.getObjectByName('euro-office-editor');return g && g.visible && g.getWorldScale(g.scale.clone()).length()>.3}''')
    page.wait_for_timeout(700)
    page.screenshot(path=str(ROOT / 'artifacts/euro-office.png'))
    print('PASS Euro Office 3D document editor appears in the Nextcloud scene', flush=True)
    for name in ['nextcloud', 'zimbra']:
        page.evaluate('''name=>{const e=document.getElementById(name);scrollTo({top:e.getBoundingClientRect().top+scrollY+(e.offsetHeight-innerHeight)*.97,behavior:'instant'})}''', name)
        page.wait_for_function('name=>window.productExplorers[name].scene && window.productExplorers[name].progress>.85', arg=name)
        meshes = page.evaluate('''name=>{let n=0;const bundle=productExplorers[name].scene;(bundle.scene||bundle).traverse(o=>{if(o.isMesh)n++});return n}''', name)
        assert meshes > 10
        if name == 'nextcloud':
            page.wait_for_function('productExplorers.nextcloud.drawers[0].position.z>1')
            page.wait_for_function('''()=>{const b=productExplorers.nextcloud.scene;const g=b.scene.getObjectByName('nextcloud-talk-meeting');return g && g.visible && g.getWorldScale(g.scale.clone()).length()>.3}''')
        else:
            page.wait_for_function('productExplorers.zimbra.flap.rotation.x < -1 && productExplorers.zimbra.letter.position.y>.8')
        page.wait_for_timeout(700)
        page.screenshot(path=str(ROOT / f'artifacts/{name}.png'))
        print(f'PASS {name} scroll-controlled 3D scene ({meshes} meshes)', flush=True)
    for name in ['nextcloud', 'zimbra', 'monitoring', 'network']:
        trigger = page.locator(f'[data-project="{name}"]')
        trigger.click()
        assert page.locator('#project-dialog').is_visible()
        if name == 'nextcloud':
            assert 'Euro Office' in page.locator('#dialog-body').inner_text()
            assert 'Nextcloud Talk' in page.locator('#dialog-body').inner_text()
        assert page.locator('#project-dialog').evaluate('e=>e.getAnimations().some(a=>a.playState==="running")')
        page.wait_for_timeout(650)
        if name == 'nextcloud':
            page.screenshot(path=str(ROOT / 'artifacts/popup.png'))
        page.keyboard.press('Escape')
        page.wait_for_function('!document.querySelector("#project-dialog").open')
        assert page.evaluate('document.activeElement.dataset.project') == name
        print(f'PASS {name} animated popup entry, exit, and focus return', flush=True)
    page.emulate_media(reduced_motion='reduce')
    for name in ['nextcloud', 'zimbra']:
        page.locator(f'#{name} [data-product-phase="2"]').click()
        page.wait_for_function('name=>productExplorers[name].progress>.85', arg=name)
        assert page.locator(f'#{name} [data-product-phase="2"]').get_attribute('aria-pressed') == 'true'
        print(f'PASS {name} reduced-motion stage controls', flush=True)
    for width in [320, 390, 768, 1024, 1440]:
        page.set_viewport_size({'width': width, 'height': 844})
        page.wait_for_timeout(150)
        assert not page.evaluate('document.documentElement.scrollWidth>innerWidth'), width
    print('PASS product sections fit phone, tablet, and desktop widths', flush=True)
    assert not errors, errors
    print('PASS no uncaught JavaScript exceptions', flush=True)
    browser.close()
