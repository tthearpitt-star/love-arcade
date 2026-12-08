"""Two phones play the first round of each listed game through the real UI.
Usage: python3 test/browser/smoke_games.py BASE OUTDIR [game-id ...]  (all games when none given)"""
import sys, os, json, re, time
from playwright.sync_api import sync_playwright, expect
BASE, OUT, IDS = sys.argv[1], sys.argv[2], sys.argv[3:] or ['spell-duel', 'tod-after-dark', 'fantasy-match', 'strip-spinner', 'spicy-dice', 'never-have-i-ever-ad', 'would-you-rather-ad', 'most-likely-ad']
RUN = int(time.time()) % 100000
errors, overflows, typing, fit = [], [], [], {}
OVERFLOW_JS = "() => ({ W: document.documentElement.clientWidth, S: document.documentElement.scrollWidth })"
# Elements poking past the screen edge (even when a parent clips them) — catches hidden half-lists.
EDGE_JS = """() => { const W = document.documentElement.clientWidth, bad = [];
  for (const el of document.querySelectorAll('#app *')) {
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || (r.right <= W + 1 && r.left >= -1)) continue;
    let p = el.parentElement, skip = false;
    while (p && p.id !== 'app') { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll') { skip = true; break; } p = p.parentElement; }
    if (!skip && !el.closest('.skip-link, [data-clip]')) bad.push((typeof el.className === 'string' && el.className ? '.' + el.className.split(' ')[0] : el.tagName) + '@' + Math.round(r.left) + '..' + Math.round(r.right));
  } return bad.slice(0, 4); }"""

with sync_playwright() as p:
    br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    vw, vh = (int(x) for x in os.environ.get("VIEWPORT", "390x844").split("x"))
    phone = dict(viewport={"width": vw, "height": vh}, device_scale_factor=2, is_mobile=True, has_touch=True)
    ctxs = [br.new_context(**phone), br.new_context(**phone)]
    for c in ctxs: c.add_init_script("localStorage.setItem('la:age18', 'true')")
    if os.environ.get("LITE"):  # force lite mode, as a low-end phone would get
        for c in ctxs: c.add_init_script("localStorage.setItem('la:lite', JSON.stringify('on'))")
    A = ctxs[0].new_page(); B = ctxs[1].new_page()
    for n, pg in (("A", A), ("B", B)):
        pg.on("console", lambda m, n=n: errors.append(f"[{n}] {m.text}") if m.type == "error" else None)
        pg.on("pageerror", lambda e, n=n: errors.append(f"[{n}] {e}"))
    def shot(pg, name):
        pg.wait_for_timeout(450); o = pg.evaluate(OVERFLOW_JS)
        if o["S"] > o["W"]: overflows.append(name)
        edge = pg.evaluate(EDGE_JS)
        if edge: overflows.append(f"{name}: {edge}")
        if pg.locator(".stage input:visible, .stage textarea:visible").count(): typing.append(name)
        over = pg.evaluate("() => document.documentElement.scrollHeight - innerHeight")
        if name.startswith("g-") and over > 0: fit[name] = over
        if os.environ.get("LITE") and not pg.evaluate("document.documentElement.classList.contains('lite')"): errors.append(f"lite mode missing on {name}")
        pg.screenshot(path=f"{OUT}/{name}.png")
    A.goto(BASE + "/signup"); A.locator("#username").fill(f"Kai{RUN}"); A.locator("#email").fill(f"kai{RUN}@ex.com"); A.locator("#password").fill("lovearcade1")
    A.get_by_role("button", name="Create my account").click(); A.wait_for_url("**/home")
    A.goto(BASE + "/room/create"); A.get_by_role("button", name=re.compile("Create private room")).click()
    expect(A.locator(".modal input")).to_be_visible(); invite = A.locator(".modal input").input_value(); A.keyboard.press("Escape")
    B.goto(invite); B.locator("#nick").fill("Mia"); B.get_by_role("button", name=re.compile("Join as guest")).click()
    expect(A.locator(".players")).to_contain_text("Mia")

    def who(sel):
        for _ in range(40):
            if A.locator(sel).count(): return A, B
            if B.locator(sel).count(): return B, A
            A.wait_for_timeout(150)
        raise Exception(f"nobody has {sel}")
    def start(gid):
        from json import dumps
        name = A.evaluate(f"async () => (await import('/js/shared/catalog.js')).GAME_MAP[{dumps(gid)}].name")
        A.locator(".lobby-game", has_text=name.replace(": After Dark", "")).first.click()
        expect(B.locator(".lobby-game[aria-pressed='true']")).to_contain_text(name.replace(": After Dark", ""))
        if A.evaluate(f"async () => !!(await import('/js/shared/catalog.js')).GAME_MAP[{dumps(gid)}].adult"):
            for pg in (A, B):
                if pg.locator(".adult-switch input:checked").count(): continue
                pg.locator(".adult-switch").click(); pg.get_by_role("button", name=re.compile("I'm 18")).click()
            expect(A.locator(".adult-switch")).to_contain_text("On for both")
        A.get_by_role("button", name="Ready up").click(); B.get_by_role("button", name="Ready up").click()
        A.get_by_role("button", name=re.compile("Start game")).click()
        expect(A.locator(".stage-title")).to_contain_text(name, timeout=8000)
        expect(A.locator(".countdown")).to_have_count(0, timeout=8000); expect(B.locator(".countdown")).to_have_count(0, timeout=8000)
    def lobby():
        A.get_by_label("Room menu").click()
        item = A.get_by_role("button", name=re.compile("return to lobby"))
        if item.count():
            item.click(); A.locator(".modal").get_by_role("button", name="End game").click()
        else:
            A.keyboard.press("Escape"); A.get_by_role("button", name=re.compile("Back to lobby")).click()
        expect(A.locator(".lobby-games").first).to_be_visible(); expect(B.locator(".lobby-games").first).to_be_visible()

    for gid in IDS:
        start(gid)
        try:
            if gid == "spell-duel":
                expect(A.locator(".sd-prep")).to_be_visible(); shot(A, "g-spell-duel-prep")
                A.get_by_role("button", name=re.compile("Ready to duel")).click(); B.get_by_role("button", name=re.compile("Ready to duel")).click()
                expect(A.locator(".arena")).to_be_visible(); A.wait_for_timeout(1300); shot(A, "g-spell-duel-arena")
                for pg in (A, B):
                    pg.locator(".ar-card:not(.no):not(.ult)").first.click(); pg.locator(".ar-cast").click()
                expect(A.locator(".ar-round")).to_contain_text("Round 2", timeout=10000); A.wait_for_timeout(400); shot(A, "g-spell-duel")
            elif gid == "most-likely-ad":
                A.locator(".likely-btn").first.click(); B.locator(".likely-btn").nth(1).click()
                expect(A.locator(".answer-banner")).to_contain_text("both said"); shot(B, f"g-{gid}")
            elif gid in ("never-have-i-ever-ad", "would-you-rather-ad"):
                shot(A, f"g-{gid}-pick")
                A.locator(".choice").first.click(); B.locator(".choice").first.click(); expect(A.locator(".answer-banner")).to_be_visible(); shot(A, f"g-{gid}")
            elif gid == "tod-after-dark":
                P, Q = who(".tod-pick button"); shot(P, "g-tod-pick"); P.locator(".tod-pick button").nth(1).click()
                expect(P.locator(".tod-card.pack-wild, .tod-card.pack-spicy")).to_be_visible(); P.wait_for_timeout(400); shot(P, f"g-{gid}")
            elif gid == "fantasy-match":
                shot(A, "g-fantasy-card")
                total = int(A.evaluate("() => document.querySelector('.turn-banner')?.textContent.match(/\\/(\\d+)/)?.[1] || 18"))
                for k in range(total):
                    A.locator(".fz-btn").nth(2 if k % 3 else 1).click(); A.wait_for_timeout(230)
                for k in range(total):
                    B.locator(".fz-btn").nth(2 if k % 2 else 0).click(); B.wait_for_timeout(230)
                expect(A.locator(".fz-list")).to_be_visible(); shot(A, f"g-{gid}")
            elif gid == "spicy-dice":
                P, Q = who(".roll-btn"); P.locator(".roll-btn").click()
                expect(Q.get_by_role("button", name=re.compile("Done!"))).to_be_visible(); P.wait_for_timeout(900); shot(P, f"g-{gid}"); shot(Q, f"g-{gid}-partner")
            elif gid == "strip-spinner":
                P, Q = who(".roll-btn"); shot(P, "g-spinner-before"); P.locator(".roll-btn").click()
                P.wait_for_timeout(3000); expect(P.locator(".spin-card")).to_be_visible(); shot(P, f"g-{gid}"); shot(Q, f"g-{gid}-partner")
            print("ok", gid, flush=True)
        except Exception as e:
            A.screenshot(path=f"{OUT}/FAIL-{gid}-A.png"); B.screenshot(path=f"{OUT}/FAIL-{gid}-B.png")
            print("FAIL", gid, str(e).split("\n")[0][:300], flush=True)
        lobby()
    print(json.dumps({"errors": errors, "overflows": overflows, "typing": typing, "fit": fit}))
    br.close()
