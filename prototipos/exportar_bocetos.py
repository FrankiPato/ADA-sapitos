# Exporta cada pantalla de bocetos.html a un PNG (uso: python exportar_bocetos.py)
import pathlib
from playwright.sync_api import sync_playwright
d = pathlib.Path(__file__).parent
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1400, "height": 900}, device_scale_factor=1.5)
    pg.goto((d / "bocetos.html").resolve().as_uri())
    for s in pg.query_selector_all("section.screen"):
        s.screenshot(path=str(d / f"{s.get_attribute('id')}.png"))
    b.close()
