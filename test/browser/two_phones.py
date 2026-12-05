"""Real-browser acceptance run: two phones (separate browser contexts, separate
cookies) play LOVE ARCADE against each other through the actual UI.
Captures screenshots and reports console errors.
Usage: python3 test/browser/two_phones.py http://localhost:4000 OUTDIR"""
import sys, json, re, time
from playwright.sync_api import sync_playwright, expect

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4000"
OUT = sys.argv[2] if len(sys.argv) > 2 else "/tmp/la-shots"
errors = []
RUN = int(time.time()) % 100000
EMAIL = f"alex{RUN}@example.com"

def attach(page, name):
    page.on("console", lambda m: errors.append(f"[{name}] {m.type}: {m.text}") if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(f"[{name}] pageerror: {e}"))

OVERFLOW_JS = """() => { const W = document.documentElement.clientWidth; const out = [];
  for (const el of document.querySelectorAll('body *')) { const r = el.getBoundingClientRect();
    if (r.width && (r.right > W + 1 || r.left < -1) && !el.closest('.skip-link, .scroller, .chips, .quick-reacts, .tabs, .fx-layer, .toasts, .chat-panel:not(.open)')) out.push(el.tagName + '.' + el.className + ' ' + Math.round(r.left) + '..' + Math.round(r.right)); }
  return { W, scrollW: document.documentElement.scrollWidth, out: out.slice(0, 5) }; }"""
overflows = []

def shot(page, name, full=False):
    page.wait_for_timeout(500)
    o = page.evaluate(OVERFLOW_JS)
    if o["out"] or o["scrollW"] > o["W"]: overflows.append({name: o})
    page.screenshot(path=f"{OUT}/{name}.png", full_page=full)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    phone = dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    ca = browser.new_context(**phone); cb = browser.new_context(**phone)
    A = ca.new_page(); B = cb.new_page(); attach(A, "A"); attach(B, "B")

    try:
        # ---- Player A: landing → sign up → dashboard
        A.goto(BASE + "/")
        expect(A.get_by_role("heading", name=re.compile("Play, Laugh"))).to_be_visible()
        shot(A, "01-landing"); shot(A, "01b-landing-full", full=True)
        A.get_by_role("link", name="Get Started").first.click()
        A.get_by_label("unicorn").click()
        A.locator("#username").fill(f"Alex{RUN}"); A.locator("#email").fill(EMAIL); A.locator("#password").fill("lovearcade1")
        A.get_by_role("button", name="Create my account").click()
        expect(A.get_by_role("heading", name=re.compile("Welcome back, Alex"))).to_be_visible()
        shot(A, "02-dashboard"); shot(A, "02b-dashboard-full", full=True)
        A.goto(BASE + "/games"); expect(A.get_by_role("heading", name="Game library")).to_be_visible()
        shot(A, "03-library")
        A.goto(BASE + "/games/connect-four"); shot(A, "03b-game-detail")

        # ---- Create room
        A.goto(BASE + "/room/create")
        A.locator(".chip", has_text="All").first.click()
        A.get_by_role("button", name=re.compile("Tic Tac Toe")).click()
        A.get_by_role("button", name=re.compile("Create private room")).click()
        expect(A.locator(".room-code .code-text")).to_have_text(re.compile(r"LA-[A-Z0-9]{4}"))
        expect(A.locator(".modal input")).to_be_visible()
        shot(A, "04-invite")
        invite = A.locator(".modal input").input_value(); code = A.locator(".room-code .code-text").inner_text()
        A.keyboard.press("Escape")
        shot(A, "05-room-waiting")

        # ---- Player B: opens the invite on another phone, joins as guest
        B.goto(invite)
        expect(B.get_by_role("heading", name=re.compile(r"Alex\d* invited you"))).to_be_visible()
        B.get_by_label("fox").click(); B.locator("#nick").fill("Sam")
        shot(B, "06-join-guest")
        B.get_by_role("button", name=re.compile("Join as guest")).click()
        expect(B.locator(".room-code .code-text")).to_have_text(code)
        expect(A.locator(".players")).to_contain_text("Sam")
        shot(B, "07-guest-lobby")

        # ---- Chat + reactions
        B.locator(".chat-fab").click()
        B.get_by_role("textbox", name="Message").fill("hiii 💗 ready to lose?"); B.keyboard.press("Enter")
        A.locator(".chat-fab").click()
        expect(A.locator(".chat-log")).to_contain_text("ready to lose?")
        A.locator(".msg:not(.mine) .bubble").last.click()
        A.locator(".react-pop button[aria-label='React 😂']").click()
        expect(B.locator(".msg.mine .reactions")).to_contain_text("😂")
        A.get_by_role("textbox", name="Message").fill("never 😤"); A.keyboard.press("Enter")
        expect(B.locator(".chat-log")).to_contain_text("never")
        shot(B, "08-chat")
        A.get_by_label("Close chat").click(); B.get_by_label("Close chat").click()

        # ---- Tic Tac Toe through the UI
        A.get_by_role("button", name="Ready up").click(); B.get_by_role("button", name="Ready up").click()
        expect(A.get_by_role("button", name=re.compile("Start game"))).to_be_enabled()
        shot(A, "09-lobby-ready")
        A.get_by_role("button", name=re.compile("Start game")).click()
        expect(B.locator(".countdown")).to_be_visible(); shot(B, "10-countdown")
        expect(A.locator(".ttt")).to_be_visible(timeout=8000); expect(B.locator(".ttt")).to_be_visible(timeout=8000)
        cell = lambda pg, i: pg.locator(".ttt button").nth(i)
        cell(A, 0).click(); expect(cell(B, 0).locator("svg")).to_be_visible()
        cell(B, 3).click(); expect(cell(A, 3).locator("svg")).to_be_visible()
        cell(A, 1).click(); expect(cell(B, 1).locator("svg")).to_be_visible()
        shot(B, "11-ttt-midgame")
        B.reload()  # refresh mid-game must not corrupt the match
        expect(cell(B, 1).locator("svg")).to_be_visible(timeout=8000)
        cell(B, 4).click(); expect(cell(A, 4).locator("svg")).to_be_visible()
        cell(A, 2).click()
        expect(A.locator(".result-card")).to_contain_text("You won", timeout=6000)
        expect(B.locator(".result-card")).to_contain_text(re.compile(r"Alex\d* won"))
        expect(A.locator(".reward-box")).to_be_visible(timeout=5000)
        shot(A, "12-ttt-win"); shot(B, "13-ttt-loss")
        assert A.locator(".vs .score").inner_text() == B.locator(".vs .score").inner_text() == "1 – 0"

        # ---- Rematch (guest starts)
        A.get_by_role("button", name=re.compile("Rematch")).click()
        B.get_by_role("button", name=re.compile("Accept rematch")).click()
        expect(B.locator(".turn-banner")).to_contain_text("Your turn", timeout=8000)

        def lobby():
            A.get_by_label("Room menu").click()
            A.get_by_role("button", name=re.compile("return to lobby")).click()
            A.locator(".modal").get_by_role("button", name="End game").click()
            expect(A.locator(".lobby-games")).to_be_visible(); expect(B.locator(".lobby-games")).to_be_visible()

        def start(name):
            A.locator(".stage .chip", has_text="All").first.click(); A.locator(".lobby-game", has_text=name).click()
            expect(B.locator(".lobby-game[aria-pressed='true']")).to_contain_text(name)
            A.get_by_role("button", name="Ready up").click(); B.get_by_role("button", name="Ready up").click()
            A.get_by_role("button", name=re.compile("Start game")).click()
            expect(A.locator(".stage-title")).to_contain_text(name, timeout=8000)
            expect(B.locator(".stage-title")).to_contain_text(name, timeout=8000)
            expect(A.locator(".countdown")).to_have_count(0, timeout=8000); expect(B.locator(".countdown")).to_have_count(0, timeout=8000)
            A.wait_for_timeout(300)

        lobby()

        # ---- Connect Four: first player wins vertically
        start("Connect Four")
        first, second = (A, B) if A.locator(".turn-banner .you").count() else (B, A)
        for i in range(3):
            first.get_by_label("Drop in column 4").click(); expect(second.locator(".c4 .cell i")).to_have_count(2 * i + 1)
            second.get_by_label("Drop in column 1").click(); expect(first.locator(".c4 .cell i")).to_have_count(2 * i + 2)
        shot(A, "14-connect-four")
        first.get_by_label("Drop in column 4").click()
        expect(first.locator(".result-card")).to_contain_text("You won", timeout=6000)
        shot(first, "15-connect-four-win")
        first.get_by_role("button", name=re.compile("Back to lobby")).click()

        # ---- Rock Paper Scissors: best of three
        start("Rock Paper Scissors")
        shot(B, "16-rps")
        A.get_by_role("button", name="rock").click(); B.get_by_role("button", name="scissors").click()
        expect(A.locator(".history span")).to_have_count(1); A.wait_for_timeout(1900)
        A.get_by_role("button", name="rock").click(); B.get_by_role("button", name="scissors").click()
        expect(A.locator(".result-card")).to_contain_text("You won", timeout=6000)
        shot(B, "17-rps-result")
        A.get_by_role("button", name=re.compile("Back to lobby")).click()

        # ---- Would You Rather
        start("Would You Rather?")
        A.locator(".choice").first.click()
        expect(B.locator(".waiting-note")).to_contain_text("has chosen")
        B.locator(".choice").first.click()
        expect(A.locator(".answer-banner")).to_contain_text("Same choice")
        shot(A, "18-wyr-reveal")
        lobby()

        # ---- Truth or Dare with consent toggles
        A.locator(".stage .chip", has_text="All").first.click(); A.locator(".lobby-game", has_text="Truth or Dare").click()
        expect(B.locator(".options")).to_be_visible()
        shot(A, "19-tod-options")
        start("Truth or Dare")
        who, other = (A, B) if A.locator(".tod-pick").count() else (B, A)
        who.get_by_role("button", name=re.compile("Dare")).click()
        expect(other.locator(".tod-card .text")).to_be_visible()
        shot(who, "20-tod-card"); shot(other, "20b-tod-partner")
        other.get_by_role("button", name=re.compile("Done — give")).click()
        expect(who.locator(".turn-banner")).to_contain_text("Turn 2")
        lobby()

        # ---- Who Knows Whom Better
        start("Who Knows Whom Better?")
        A.locator(".opt-grid button").nth(1).click(); B.locator(".opt-grid button").nth(1).click()
        expect(A.locator(".answer-banner")).to_be_visible()
        shot(B, "21-wkwb-reveal")
        lobby()

        # ---- Memory Match
        start("Memory Match")
        first = A if A.locator(".turn-banner .you").count() else B
        first.locator(".mm button").nth(0).click(); first.wait_for_timeout(300)
        first.locator(".mm button").nth(1).click()
        first.wait_for_timeout(400)
        shot(first, "22-memory")
        lobby()

        # ---- Emoji Riddles (relaxed)
        start("Emoji Riddles")
        A.get_by_role("textbox", name="Your guess").fill("lion king"); A.get_by_role("button", name="Guess").click()
        B.get_by_role("button", name="Skip").click()
        expect(A.locator(".answer-banner")).to_contain_text("It was")
        shot(A, "23-emoji-reveal")
        lobby()

        # ---- Word Scramble
        start("Word Scramble")
        A.get_by_role("button", name=re.compile("Hint")).click()
        B.get_by_role("button", name=re.compile("Hint")).click(); B.get_by_role("button", name=re.compile("Hint")).click()
        A.get_by_role("textbox", name="Your answer").fill("zzzz"); A.get_by_role("button", name="Guess").click()
        A.wait_for_timeout(500)
        shot(A, "24-word-scramble"); shot(B, "24b-word-scramble-hints")
        lobby()

        # ---- Reaction Race
        start("Reaction Race")
        shot(A, "25-reaction-wait")
        A.wait_for_selector(".rr-pad.go", timeout=9000)
        A.locator(".rr-pad").dispatch_event("pointerdown"); B.wait_for_timeout(120); B.locator(".rr-pad").dispatch_event("pointerdown")
        expect(A.locator(".rr-pad.result")).to_be_visible(timeout=5000)
        shot(A, "26-reaction-result")
        lobby()

        # ---- Security: a third phone can't get in
        cc = browser.new_context(**phone); C = cc.new_page(); attach(C, "C")
        C.goto(invite)
        expect(C.get_by_role("heading", name=re.compile("full"))).to_be_visible()
        shot(C, "27-third-player-blocked")
        C.goto(A.url)
        expect(C).to_have_url(re.compile("/login"))

        # ---- Desktop layout
        cd = browser.new_context(viewport={"width": 1440, "height": 900})
        cd.add_cookies(ca.cookies())
        D = cd.new_page(); attach(D, "D")
        D.goto(A.url); expect(D.locator(".lobby-games")).to_be_visible(); shot(D, "28-desktop-room")
        D.goto(BASE + "/home"); shot(D, "29-desktop-home")
        D.goto(BASE + "/profile?tab=achievements"); shot(D, "30-desktop-achievements")
        D.goto(BASE + "/"); shot(D, "31-desktop-landing")

    except Exception:
        print(json.dumps({"overflows": overflows, "A": A.evaluate(OVERFLOW_JS), "B": B.evaluate(OVERFLOW_JS)}, indent=1))
        A.screenshot(path=f"{OUT}/FAIL-A.png"); B.screenshot(path=f"{OUT}/FAIL-B.png"); raise
    errs = [e for e in errors if "favicon" not in e]
    json.dump({"email": EMAIL, "password": "lovearcade1", "run": RUN}, open(f"{OUT}/creds.json", "w"))
    print(json.dumps({"errors": errs, "overflows": overflows, "invite": invite, "code": code}, indent=2))
    browser.close()
