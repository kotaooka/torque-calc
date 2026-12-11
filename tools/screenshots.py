from playwright.sync_api import sync_playwright
from qcw_shot import OUT, open_page, serve

URL = serve()


def open_at(b, path='index.html', **ctx):
    pg = open_page(b, URL + path, 'Torque' if path.startswith('en/') else '締付け', '48.5', **ctx)
    pg.evaluate("localStorage.removeItem('torque-calc-inputs')"); pg.reload(); pg.wait_for_load_state('networkidle')
    pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(300)
    return pg


def scroll_to(pg, sel):
    pg.evaluate(f"window.scrollTo(0, document.querySelector('{sel}').getBoundingClientRect().top + scrollY - document.querySelector('header.top').offsetHeight - 12)")
    pg.wait_for_timeout(200)


def shoot_all(b, path, pre):
    pg = open_at(b, path, viewport={'width': 1100, 'height': 1000}, color_scheme='light')
    pg.screenshot(path=str(OUT / f'{pre}main.png'), full_page=False)
    pg.click('nav.tabs button[data-tab="table"]'); pg.wait_for_timeout(300)
    pg.screenshot(path=str(OUT / f'{pre}table.png'), full_page=False)
    m = open_at(b, path, viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, color_scheme='dark')
    scroll_to(m, '#cKpi')
    m.screenshot(path=str(OUT / f'{pre}mobile.png'))


with sync_playwright() as p:
    b = p.chromium.launch()
    shoot_all(b, 'index.html', '')
    shoot_all(b, 'en/index.html', 'en-')
    b.close()
print('docs/screenshots/ に保存しました')
