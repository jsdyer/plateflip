"""Exercise the quiz, table and deep links at an actual project subpath."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import tempfile
import shutil
from threading import Thread
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]

def exercise(page):
    g=page.locator
    page.set_default_timeout(7000)
    g('#quiz').wait_for()
    def fits():
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    fits()
    g('#compare').press('Enter')
    assert g('#snapshot').is_visible()
    assert g('#portions .difference').all_text_contents()==['+2.45 kg','-2.01 kg']
    assert '10.8×' in g('#portions').inner_text() and '76% less' in g('#portions').inner_text()
    assert g('#portions .track').evaluate_all('els => new Set(els.map(el=>el.clientWidth)).size')==1
    assert g('#menu button').count()==5
    assert g('#then').input_value()=='1985'
    assert g('#now').input_value()=='2025'
    g('#snapshot summary').click()
    assert '34,714' in g('#records').inner_text()
    fits()
    g('#menu button').nth(1).press('Space')
    assert 'L per person' in g('#basis').inner_text()
    g('#then').select_option('1960')
    assert 'Suppressed' in g('#portions').inner_text()
    assert g('#portions .difference').count()==1
    g('#now').select_option('1961')
    g('#then').select_option('2024')
    assert g('#now').input_value()=='2025'
    assert '1 year of change' in g('#duration').inner_text()
    page.reload()
    g('#snapshot').wait_for()
    assert g('#then').input_value()=='2024'
    assert g('#menu button').nth(1).get_attribute('aria-pressed')=='true'
    fits()
    g('#play').click()
    for i,year in enumerate([2012,1976,1995,2009,1974]):
        g('#choices button').filter(has_text=str(year)).click()
        assert g('#year').inner_text()==str(year)
        assert 'record' in g('#evidence').inner_text()
        fits()
        if i==0:
            assert g('#change .ahead').all_text_contents()==['1.28 kg','1.32 kg']
            g('#flip').press('Enter')
            assert g('#then').input_value()=='2011'
            assert g('#now').input_value()=='2012'
            g('#draw').click()
            assert g('#cursor').get_attribute('min')=='2011'
            assert g('#year').inner_text()=='2012'
            g('#play').click()
            g('#take').click()
            assert g('#a').input_value()=='v108963'
            g('#play').click()
        if i==4:assert '5 / 5' in g('#message').inner_text()
        g('#next').click()
    g('#swap-game').press('Space')
    assert page.url.endswith('#pick-a-plate')
    series=json.loads((ROOT/'web/food.json').read_text())['series']
    presets=json.loads((ROOT/'web/presets.json').read_text())
    for i,pair in enumerate(presets['pairs']):
        year=g('#prompt').inner_text().rstrip('?').split()[-1]
        if i==0:first=year
        winner=max(range(2),key=lambda j:series[pair['ids'][j]]['years'][year][0])
        g('#plates button').nth(winner).press('Enter')
        assert g('#year').inner_text()==year
        assert g('#plates button:disabled').count()==2
        assert g('#next').evaluate('el => el === document.activeElement')
        assert g('#score').inner_text().lower()==f'{i+1} correct'
        fits()
        g('#next').press('Enter')
    assert first not in g('#prompt').inner_text()
    g('#swap-game').click()
    g('#choices button').first.press('Enter')
    assert 'You chose 1988' in g('#message').inner_text()
    assert g('#choices .correct').inner_text()=='2012'
    assert g('#choices .wrong').inner_text()=='1988'
    g('#explore').click()
    assert g("#a").input_value()=="v108963"
    g("#reset").click()
    assert '1.97' in g('#legend').inner_text()
    g('#query').fill('v108526')
    g('#a').select_option('v108526')
    assert g('#b').input_value()==''
    g('#b').select_option('v108694')
    g('#mode').select_option('1')
    assert g('#a').input_value()=='v41356499'
    g('#start').select_option('2000')
    g('#end').select_option('2010')
    g('#cursor').press('Home')
    assert g('#year').inner_text()=='2000'
    g('#plus').click()
    g('#compare-range').click()
    assert 'experimental' in g('#basis').inner_text()
    assert g('#then').input_value()=='2000'
    assert g('#now').input_value()=='2010'
    fits()
    g('#explore').click()
    page.reload()
    g('#graph').wait_for()
    assert g('#year').inner_text()=='2001'
    fits()
    with page.expect_download() as dl:g('#csv').click()
    assert len(dl.value.path().read_text().splitlines())==23
    g('.suggest summary').click()
    g('#examples button').nth(4).click()
    assert 'Negative estimate' in g('#legend').inner_text()
    g('#end').select_option('1984')
    g('#compare-range').click()
    assert 'Negative estimate' in g('#portions').inner_text()
    assert g('#portions .difference').count()==0
    g('#other').click()
    g('#examples button').nth(5).click()
    assert 'Unavailable' in g('#legend').inner_text()
    g('#start').select_option('2020')
    g('#compare').press('Enter')
    assert g('#then').input_value()=='2020'
    assert 'Unavailable' in g('#portions').inner_text()
    g('#explore').click()
    g('#history summary').click();fits()
    g('#reset').click()
    g('#query').fill('<img onerror=alert(42)>')
    assert '0 matches' in g('#found').inner_text()
    fits()

def main():
    with tempfile.TemporaryDirectory()as tmp:
        shutil.copytree(ROOT/'dist',Path(tmp)/'plateflip')
        server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=tmp))
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright()as pw:
                b=pw.chromium.launch()
                for width in [320,390,1280]:
                    page=b.new_page(viewport={'width':width,'height':860})
                    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
                    page.route('**/assets/*',lambda r:r.fulfill(body=''))
                    page.goto('http://127.0.0.1:'+str(server.server_port)+'/plateflip/')
                    exercise(page)
                    assert not errors,errors
                    page.screenshot(path=ROOT/'browser-checks'/f'{width}.png')
                    page.close()
                b.close()
        finally:server.shutdown()
    print('Both Plate Flip quizzes, comparison and explorer passed at three widths')

if __name__=='__main__':main()
