"""PWA checks: installable manifest, service worker shell, wake banner, update prompt.
Usage: python3 test/browser/pwa.py BASE OUTDIR PUBLIC_DIR"""
import sys, json, time, pathlib
from playwright.sync_api import sync_playwright, expect
BASE, OUT, PUB = sys.argv[1], sys.argv[2], pathlib.Path(sys.argv[3])
errors = []
with sync_playwright() as p:
    br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    ctx.add_init_script("localStorage.setItem('la:age18', 'true')")
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    # 1. Manifest + installability (Chrome's own verdict)
    pg.goto(BASE + "/")
    cdp = ctx.new_cdp_session(pg)
    pg.wait_for_function("navigator.serviceWorker && navigator.serviceWorker.controller !== null || (async () => (await navigator.serviceWorker.ready) && false)()", timeout=15000) if False else None
    pg.evaluate("navigator.serviceWorker.ready")
    for _ in range(40):
        ok = pg.evaluate("!!navigator.serviceWorker.controller")
        if ok: break
        pg.reload(); pg.wait_for_timeout(500)
    m = cdp.send("Page.getAppManifest")
    inst = cdp.send("Page.getInstallabilityErrors")
    print("manifest errors:", m.get("errors"), "| installability:", inst.get("installabilityErrors"))
    cached = pg.evaluate("async () => { const ks = await caches.keys(); const c = await caches.open(ks[0]); return [ks, (await c.keys()).length]; }")
    print("controller:", pg.evaluate("!!navigator.serviceWorker.controller"), "caches:", cached)
    # 2. Slow server: the shell still paints from cache and the wake banner explains the wait
    def slow(route):
        time.sleep(4); route.continue_()
    pg.route("**/api/me", slow)
    pg.goto(BASE + "/games")
    expect(pg.locator("#wake")).to_be_visible(timeout=4000); pg.screenshot(path=f"{OUT}/wake.png")
    expect(pg.locator("#wake")).to_have_count(0, timeout=8000)
    pg.unroute("**/api/me")
    expect(pg.locator(".game-card, .lib-card, .card").first).to_be_visible()
    # 3. New deploy: update banner appears, Refresh swaps to the new version
    css = PUB / "css" / "app.css"; orig = css.read_text()
    try:
        css.write_text(orig + "\n/* pwa-test */\n")
        pg.evaluate("navigator.serviceWorker.getRegistration().then((r) => r.update())")
        expect(pg.locator(".update-banner")).to_be_visible(timeout=15000); pg.screenshot(path=f"{OUT}/update.png")
        old = pg.evaluate("caches.keys()")
        pg.locator(".update-banner .btn").click(); pg.wait_for_load_state("load"); pg.wait_for_timeout(1500)
        new = pg.evaluate("caches.keys()")
        print("update:", old, "->", new)
        assert new != old and len(new) == 1, "old cache cleaned up and new one active"
    finally:
        css.write_text(orig)
    print(json.dumps({"errors": errors}))
    br.close()
