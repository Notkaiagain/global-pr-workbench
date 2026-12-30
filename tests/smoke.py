"""Optional browser regression test. Run from the repository root."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=True)
    page = browser.new_page()
    errors, traffic = [], []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("request", lambda req: traffic.append(req.url) if not req.url.startswith('file:') else None)
    page.on("dialog", lambda d: d.accept())
    page.set_default_timeout(2500)
    page.goto(Path("docs/index.html").resolve().as_uri())
    def click(name):
        page.get_by_role("button", name=name, exact=True).first.click()
    def go(route):
        page.locator('nav a[href="#' + route + '"]').click()
        page.locator('nav a.on[href="#' + route + '"]').wait_for()
    for route in ['planning','tasks','media','risk','peers','review','settings','home']:
        go(route)
        assert page.locator('#view').inner_text()
    click('Start blank')
    page.locator('[name=name]').fill('Sample <b>text</b>')
    click('Save')
    assert page.locator('#brand').inner_text() == 'Sample <b>text</b>'
    go('planning')
    assert page.locator('canvas').bounding_box()['height'] > 100
    click('New task')
    page.locator('[name=title]').fill('Pitch')
    click('Save')
    click('Complete')
    go('tasks')
    click('Reopen')
    go('media')
    page.locator('#upload').set_input_files(dict(name='demo.json', mimeType='application/json',
        buffer=b'[{"title":"<img src=x>","source":"Test","date":"2026-01-01","campaign":"Pilot"}]'))
    page.get_by_text('<img src=x>', exact=True).wait_for()
    assert not page.locator('img').count()
    go('review')
    assert 'Pilot' in page.locator('#view').inner_text()
    go('settings')
    click('Remember on this device')
    page.reload()
    go('tasks')
    assert 'Pitch' in page.locator('#view').inner_text()
    for width in [390,1280]:
        page.set_viewport_size(dict(width=width,height=850))
        go('home')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        go('planning')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    browser.close()
    assert not errors and not traffic, (errors,traffic)
    print('Passed. No external browser requests.')
