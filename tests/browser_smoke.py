"""Exercise the quiz, table and deep links at an actual project subpath."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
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
    for i,year in enumerate([2012,1976,1995,2009,1974]):
        g('#choices button').filter(has_text=str(year)).click()
        assert g('#year').inner_text()==str(year)
        assert 'record' in g('#evidence').inner_text()
        fits()
        if i==0:
            g('#take').click()
            assert g('#a').input_value()=='v108963'
            g('#play').click()
        if i==4:assert '5 / 5' in g('#message').inner_text()
        g('#next').click()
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
    page.reload()
    g('#graph').wait_for()
    assert g('#year').inner_text()=='2001'
    fits()
    with page.expect_download() as dl:g('#csv').click()
    assert len(dl.value.path().read_text().splitlines())==23
    g('.suggest summary').click()
    g('#examples button').nth(4).click()
    assert 'Negative estimate' in g('#legend').inner_text()
    g('#examples button').nth(5).click()
    assert 'Unavailable' in g('#legend').inner_text()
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
                for width in [320,1280]:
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
    print('Plate Flip quiz and explorer passed at both widths')

if __name__=='__main__':main()
