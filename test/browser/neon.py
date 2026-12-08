"""Real-browser acceptance run on a small phone (default 360x640): the 18+ gate,
landing, sign-up, home, the Spell Duel hub, full robot duels, then two phones in
one room playing an online Spell Duel and an After Dark game.
Usage: python3 test/browser/neon.py BASE OUTDIR   (VIEWPORT=WxH, LITE=1 optional)"""
import sys, os, json, re, time
from playwright.sync_api import sync_playwright, expect

BASE, OUT = sys.argv[1], sys.argv[2]
RUN = int(time.time()) % 100000
EMAIL = f"kai{RUN}@example.com"
errors, overflows, fit = [], [], {}
OVERFLOW_JS = """() => { const W = document.documentElement.clientWidth, bad = [];
  for (const el of document.querySelectorAll('#app *')) {
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || (r.right <= W + 1 && r.left >= -1)) continue;
    let p = el.parentElement, skip = false;
    while (p && p.id !== 'app') { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') { skip = true; break; } p = p.parentElement; }
    if (!skip && !el.closest('.skip-link')) bad.push((typeof el.className === 'string' && el.className ? '.' + el.className.split(' ')[0] : el.tagName) + '@' + Math.round(r.left) + '..' + Math.round(r.right));
  } return { W, S: document.documentElement.scrollWidth, bad: bad.slice(0, 4) }; }"""

def attach(pg, n):
    pg.on("console", lambda m: errors.append(f"[{n}] {m.text}") if m.type == "error" else None)
    pg.on("pageerror", lambda e: errors.append(f"[{n}] {e}"))

def shot(pg, name, full=False, must_fit=False):
    pg.wait_for_timeout(450)
    o = pg.evaluate(OVERFLOW_JS)
    if o["bad"] or o["S"] > o["W"]: overflows.append({name: o})
    if must_fit:
        over = pg.evaluate("() => document.documentElement.scrollHeight - innerHeight")
        if over > 2: fit[name] = over
    if os.environ.get("LITE") and not pg.evaluate("document.documentElement.classList.contains('lite')"): errors.append(f"lite missing on {name}")
    pg.screenshot(path=f"{OUT}/{name}.png", full_page=full)

def robot_turn(pg):
    """Pick a sensible spell: ultimate when charged, else an attack, else anything legal."""
    for sel in (".ar-card.ult.ready", ".ar-card.k-attack:not(.no)", ".ar-card.k-curse:not(.no)", ".ar-card:not(.no):not(.ult)"):
        c = pg.locator(sel)
        if c.count():
            c.first.click(); btn = pg.locator(".ar-cast")
            if btn.is_enabled(): btn.click(); return True
    return False

with sync_playwright() as p:
    br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    vw, vh = (int(x) for x in os.environ.get("VIEWPORT", "360x640").split("x"))
    phone = dict(viewport={"width": vw, "height": vh}, device_scale_factor=2, is_mobile=True, has_touch=True)
    ca, cb = br.new_context(**phone), br.new_context(**phone)
    if os.environ.get("LITE"):
        for c in (ca, cb): c.add_init_script("localStorage.setItem('la:lite', JSON.stringify('on'))")
    A, B = ca.new_page(), cb.new_page(); attach(A, "A"); attach(B, "B")
    try:
        # ---- 18+ gate
        A.goto(BASE + "/")
        expect(A.locator(".age-gate")).to_be_visible(); shot(A, "01-gate")
        A.get_by_role("button", name="I'm under 18").click(); expect(A.locator(".age-gate h1")).to_have_text("Come back later")
        A.reload(); expect(A.locator(".age-gate")).to_be_visible()
        A.get_by_role("button", name=re.compile("18 or older")).click(); expect(A.locator(".age-gate")).to_have_count(0)
        expect(A.get_by_role("heading", name=re.compile("Game night"))).to_be_visible(); shot(A, "02-landing"); shot(A, "02b-landing-full", full=True)
        A.reload(); A.wait_for_timeout(600); assert A.locator(".age-gate").count() == 0, "gate remembered"

        # ---- sign up → home
        A.goto(BASE + "/signup"); A.locator("#username").fill(f"Kai{RUN}"); A.locator("#email").fill(EMAIL); A.locator("#password").fill("lovearcade1")
        A.get_by_role("button", name="Create my account").click(); A.wait_for_url("**/home")
        expect(A.get_by_role("heading", name=re.compile("Hey Kai"))).to_be_visible(); shot(A, "03-home"); shot(A, "03b-home-full", full=True)
        A.locator(".dock a", has_text="18+").click(); expect(A.locator("h1", has_text="After Dark")).to_be_visible(); shot(A, "04-after-dark")

        # ---- Spell Duel hub
        A.locator(".dock a", has_text="Duel").click(); expect(A.locator(".duel-hero")).to_be_visible(); shot(A, "05-duel-hub", full=True)
        A.get_by_role("tab", name=re.compile("Wizard")).click()
        A.locator(".sd-hero", has_text="Queen").click(); expect(A.locator(".sd-hero-info")).to_contain_text("Frost Queen")
        A.locator(".sd-swatch").nth(3).click(); A.locator(".sd-opts .chip", has_text="Crown").click()
        saved = A.evaluate("JSON.parse(localStorage.getItem('la:duel:build'))")
        assert saved["hero"] == "frost" and saved["look"]["hat"] == "crown" and len(saved["spells"]) == 6, saved
        shot(A, "06-wizard", full=True)
        A.get_by_role("tab", name=re.compile("Spells")).click(); shot(A, "07-spellbook")
        A.get_by_role("tab", name=re.compile("Maps")).click(); shot(A, "08-maps")

        # ---- full robot duels: a quick one and the first villain
        for name, url in (("quick", "/duel/fight?level=easy&map=volcano&length=quick"), ("grimble", "/duel/fight?v=grimble")):
            A.goto(BASE + url); expect(A.locator(".fight-intro")).to_be_visible(); shot(A, f"09-{name}-intro", must_fit=True)
            A.get_by_role("button", name=re.compile("Fight")).click(); expect(A.locator(".arena")).to_be_visible()
            for r in range(45):
                if A.locator(".fight-result").count(): break
                if r == 1: shot(A, f"10-{name}-arena", must_fit=True)
                if robot_turn(A) and r == 2: A.wait_for_timeout(700); shot(A, f"11-{name}-clash", must_fit=True)
                for _ in range(40):
                    if A.locator(".fight-result").count() or (A.locator(".ar-card").count() and not A.locator(".arena.resolving, .arena.locked").count()): break
                    A.wait_for_timeout(200)
                A.wait_for_timeout(250)
            expect(A.locator(".fight-result")).to_be_visible(timeout=15000); shot(A, f"12-{name}-result")
            A.keyboard.press("Escape")
        camp = A.evaluate("JSON.parse(localStorage.getItem('la:duel:campaign') || '{}')")
        print("campaign after grimble:", camp, flush=True)

        # ---- room: partner joins as a guest
        A.goto(BASE + "/room/create"); shot(A, "13-create-room")
        A.get_by_role("button", name=re.compile("Create private room")).click()
        expect(A.locator(".modal input")).to_be_visible(); invite = A.locator(".modal input").input_value(); A.keyboard.press("Escape")
        B.goto(invite); B.get_by_role("button", name=re.compile("18 or older")).click()
        B.locator("#nick").fill("Mia"); B.get_by_role("button", name=re.compile("Join as guest")).click()
        expect(A.locator(".players")).to_contain_text("Mia"); shot(A, "14-lobby"); shot(B, "14b-lobby-guest")
        B.locator(".chat-fab").click(); B.get_by_role("textbox", name="Message").fill("ready to lose? 😈"); B.keyboard.press("Enter")
        expect(A.locator(".chat-log")).to_contain_text("ready to lose", timeout=5000); B.get_by_label("Close chat").click()

        # ---- online Spell Duel
        A.locator(".lobby-game.duel").click(); expect(B.locator(".lobby-game.duel[aria-pressed='true']")).to_be_visible()
        A.locator(".opt-row", has_text="Battlefield").get_by_role("button", name=re.compile("Velvet")).click()
        A.locator(".opt-row", has_text="Length").get_by_role("button", name=re.compile("Quick")).click()
        expect(B.locator(".opt-row", has_text="Battlefield").locator("[aria-pressed='true']")).to_contain_text("Velvet")
        expect(B.locator(".opt-row", has_text="Length").locator("[aria-pressed='true']")).to_contain_text("Quick")
        A.get_by_role("button", name="Ready up").click(); B.get_by_role("button", name="Ready up").click()
        A.get_by_role("button", name=re.compile("Start game")).click()
        expect(A.locator(".sd-prep")).to_be_visible(timeout=8000); expect(B.locator(".sd-prep")).to_be_visible(timeout=8000)
        shot(B, "15-prep")
        B.locator(".sd-hero", has_text="Siren").click(); B.get_by_role("button", name=re.compile("Ready to duel")).click()
        expect(A.locator(".prep-status")).to_contain_text("Mia is ready")
        A.get_by_role("button", name=re.compile("Ready to duel")).click()
        expect(A.locator(".arena")).to_be_visible(); expect(B.locator(".arena")).to_be_visible()
        expect(A.locator(".ar-hud.rival")).to_contain_text("Siren")
        shot(A, "16-online-arena", must_fit=True); shot(B, "16b-online-arena", must_fit=True)
        for r in range(40):
            if A.locator(".result-card").count(): break
            before = A.locator(".ar-round").inner_text()
            for pg in (A, B):
                if pg.locator(".ar-card").count() and not pg.locator(".arena.locked").count(): robot_turn(pg)
            if r == 0: shot(A, "17-clash", must_fit=True)
            for _ in range(60):
                if A.locator(".result-card").count() or (A.locator(".ar-round").inner_text() != before and not A.locator(".arena.resolving").count() and not B.locator(".arena.resolving").count()): break
                A.wait_for_timeout(200)
            if r == 1: shot(A, "18-online-r2", must_fit=True)
        expect(A.locator(".result-card")).to_be_visible(timeout=15000); expect(B.locator(".result-card")).to_be_visible(timeout=15000)
        A.wait_for_timeout(800); shot(A, "19-online-result"); shot(B, "19b-online-result")

        # ---- After Dark: both opt in, then a dare
        A.get_by_role("button", name=re.compile("Back to lobby")).click(); expect(A.locator(".lobby-games").first).to_be_visible()
        A.locator(".lobby-game", has_text="Truth or Dare").click(); expect(B.locator(".lobby-game[aria-pressed='true']")).to_contain_text("Truth or Dare")
        A.get_by_role("button", name="Ready up").click(); B.get_by_role("button", name="Ready up").click()
        expect(A.get_by_role("button", name=re.compile("Both opt in"))).to_be_disabled()
        for pg in (A, B):
            pg.locator(".adult-switch").click(); pg.get_by_role("button", name=re.compile("I'm 18")).click()
        expect(A.locator(".adult-switch")).to_contain_text("On for both"); shot(A, "20-consent")
        A.get_by_role("button", name="Ready up").click(); B.get_by_role("button", name="Ready up").click()
        A.get_by_role("button", name=re.compile("Start game")).click()
        expect(A.locator(".countdown")).to_have_count(0, timeout=8000)
        P, Q = (A, B) if A.locator(".tod-pick button").count() else (B, A)
        expect(P.locator(".tod-pick")).to_be_visible(timeout=5000); shot(P, "21-tod-pick", must_fit=True)
        P.locator(".tod-pick button.dare").click(); expect(P.locator(".tod-card.dare")).to_be_visible(); shot(P, "22-tod-dare", must_fit=True); shot(Q, "22b-tod-partner", must_fit=True)
        Q.get_by_role("button", name=re.compile("Done")).click()
        expect(Q.locator(".tod-pick")).to_be_visible(timeout=5000)
        json.dump({"email": EMAIL, "password": "lovearcade1", "run": RUN}, open(f"{OUT}/creds.json", "w"))
        print("OK neon flow", flush=True)
    except Exception as e:
        A.screenshot(path=f"{OUT}/FAIL-A.png"); B.screenshot(path=f"{OUT}/FAIL-B.png")
        import traceback; tb = [l for l in traceback.format_exc().splitlines() if 'neon.py' in l]
        print("FAIL", tb[-1:], str(e).split("\n")[0][:300], flush=True)
    print(json.dumps({"errors": errors, "overflows": overflows, "fit": fit}))
    br.close()
