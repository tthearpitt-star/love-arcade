"""Two phones play the first round of each listed game through the real UI.
Usage: python3 test/browser/smoke_games.py BASE OUTDIR game-id [game-id ...]"""
import sys, json, re, time
from playwright.sync_api import sync_playwright, expect
BASE, OUT, IDS = sys.argv[1], sys.argv[2], sys.argv[3:]
RUN = int(time.time()) % 100000
errors, overflows = [], []
OVERFLOW_JS = "() => ({ W: document.documentElement.clientWidth, S: document.documentElement.scrollWidth })"
# Elements poking past the screen edge (even when a parent clips them) — catches hidden half-lists.
EDGE_JS = """() => { const W = document.documentElement.clientWidth, bad = [];
  for (const el of document.querySelectorAll('#app *')) {
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || (r.right <= W + 1 && r.left >= -1)) continue;
    let p = el.parentElement, skip = false;
    while (p && p.id !== 'app') { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll') { skip = true; break; } p = p.parentElement; }
    if (!skip && !el.closest('.skip-link')) bad.push((typeof el.className === 'string' && el.className ? '.' + el.className.split(' ')[0] : el.tagName) + '@' + Math.round(r.left) + '..' + Math.round(r.right));
  } return bad.slice(0, 4); }"""

with sync_playwright() as p:
    br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    phone = dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    A = br.new_context(**phone).new_page(); B = br.new_context(**phone).new_page()
    for n, pg in (("A", A), ("B", B)):
        pg.on("console", lambda m, n=n: errors.append(f"[{n}] {m.text}") if m.type == "error" else None)
        pg.on("pageerror", lambda e, n=n: errors.append(f"[{n}] {e}"))
    def shot(pg, name):
        pg.wait_for_timeout(450); o = pg.evaluate(OVERFLOW_JS)
        if o["S"] > o["W"]: overflows.append(name)
        edge = pg.evaluate(EDGE_JS)
        if edge: overflows.append(f"{name}: {edge}")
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
        A.locator(".stage .chip", has_text="All").first.click(); A.locator(".lobby-game", has_text=name).first.click()
        expect(B.locator(".lobby-game[aria-pressed='true']")).to_contain_text(name)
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
        expect(A.locator(".lobby-games")).to_be_visible(); expect(B.locator(".lobby-games")).to_be_visible()

    def author_flow(write):
        P, Q = who(".tod-card .text >> text=/is (finishing|picking|writing|choosing)/")
        Q, P = P, Q  # the page showing "is writing" is the guesser; swap so P = author
        write(P)
        Q.locator(".stage .guess-form input").fill("my guess"); Q.locator(".stage .guess-form button").click()
        expect(P.get_by_role("button", name=re.compile("Nailed it"))).to_be_visible(); P.get_by_role("button", name=re.compile("Nailed it")).click()
        expect(Q.locator(".answer-banner")).to_be_visible()
        return P, Q

    for gid in IDS:
        start(gid)
        try:
            if gid in ("this-or-that", "love-compatibility"):
                A.locator(".choice").first.click(); B.locator(".choice").first.click(); expect(A.locator(".answer-banner")).to_be_visible()
                shot(A, f"g-{gid}")
            elif gid in ("guess-my-favourite", "guess-my-choice"):
                A.locator(".opt-grid button").nth(1).click(); B.locator(".opt-grid button").nth(1).click(); expect(A.locator(".answer-banner")).to_be_visible()
                shot(B, f"g-{gid}")
            elif gid == "complete-my-sentence":
                P, Q = author_flow(lambda P: (P.locator(".stage textarea").fill("we never stop laughing"), P.get_by_role("button", name=re.compile("Lock it in")).click()))
                shot(P, f"g-{gid}")
            elif gid == "memory-lane":
                P, Q = author_flow(lambda P: (P.locator(".stage .chip").first.click(), P.get_by_placeholder("The answer (kept secret)").fill("At the café"), P.get_by_role("button", name=re.compile("Ask it")).click()))
                shot(Q, f"g-{gid}")
            elif gid == "emoji-story":
                P, Q = author_flow(lambda P: (shot(P, "g-emoji-story-write"), P.locator(".chip", has_text="🌧️").click(), P.locator(".chip", has_text="💑").click(), P.get_by_role("button", name=re.compile("Send emoji story")).click()))
                shot(Q, f"g-{gid}")
            elif gid == "guess-the-song":
                P, Q = author_flow(lambda P: (P.get_by_placeholder("Song title (secret)").fill("Perfect"), P.get_by_placeholder(re.compile("Clue")).fill("💍👰🎶"), P.get_by_role("button", name=re.compile("Send clue")).click()))
                shot(P, f"g-{gid}")
            elif gid == "two-truths-and-a-lie":
                P, Q = who("input[placeholder='A true fact about you']")
                for i, t in enumerate(["I can juggle", "I have a cat", "I've been to space"]): P.locator(".stack input").nth(i).fill(t)
                shot(P, "g-two-truths-write"); P.get_by_role("button", name=re.compile("Send them")).click()
                Q.locator(".choice").first.click(); expect(Q.locator(".answer-banner")).to_be_visible(); shot(Q, f"g-{gid}")
            elif gid == "conversation-cards":
                P, Q = who(".tod-pick button"); P.locator(".tod-pick button", has_text="Funny").click()
                expect(Q.get_by_role("button", name=re.compile("Loved it"))).to_be_visible(); shot(Q, f"g-{gid}"); Q.get_by_role("button", name=re.compile("Loved it")).click()
            elif gid == "mystery-question":
                P, Q = who(".tod-pick button"); P.locator(".tod-pick button").click()
                P.get_by_placeholder(re.compile("Type your answer")).fill("Singing in the shower 🎤"); P.locator(".stage .guess-form button").click()
                expect(Q.locator(".reveal-row")).to_contain_text("Singing"); shot(Q, f"g-{gid}")
            elif gid == "compliment-challenge":
                P, Q = who(".guess-form:not([hidden])"); P.get_by_placeholder("Type a compliment…").fill("You have the warmest laugh"); P.locator(".stage .guess-form button").click()
                expect(Q.locator(".reveal-row")).to_contain_text("warmest"); shot(Q, f"g-{gid}")
            elif gid == "daily-couple-challenge":
                A.get_by_role("button", name=re.compile("We did it")).first.click(); B.get_by_role("button", name=re.compile("We did it")).first.click()
                expect(A.locator(".turn-banner")).to_contain_text("1/3"); shot(A, f"g-{gid}")
            elif gid == "date-spinner":
                A.get_by_role("button", name=re.compile("Spin")).click()
                expect(A.get_by_role("button", name=re.compile("Yes"))).to_be_visible(timeout=5000)
                shot(B, "g-date-spinner-vote")
                A.get_by_role("button", name=re.compile("Yes")).click(); B.get_by_role("button", name=re.compile("Yes")).click()
                expect(A.locator("h3", has_text="Your dates")).to_be_visible(); shot(A, f"g-{gid}")
            elif gid == "dots-and-boxes":
                P, Q = who(".turn-banner .you"); P.get_by_role("button", name="Horizontal line 1-1").click()
                expect(Q.locator(".turn-banner .you")).to_be_visible(); shot(Q, f"g-{gid}")
            elif gid == "four-in-a-row":
                P, Q = who(".turn-banner .you"); P.get_by_label("Drop in column 5").click()
                expect(Q.locator(".c4 .cell i")).to_have_count(1); expect(Q.locator(".c4 .cell")).to_have_count(63); shot(Q, f"g-{gid}")
            elif gid == "chess":
                P, Q = who(".turn-banner .you"); P.get_by_role("button", name="e2 white pawn").click(); P.get_by_role("button", name="e4", exact=True).click()
                expect(Q.locator("p.tiny", has_text="1. e4")).to_be_visible(); Q.get_by_role("button", name="e7 black pawn").click(); shot(Q, f"g-{gid}")
                Q.get_by_role("button", name="e5", exact=True).click(); expect(P.locator("p.tiny", has_text="e5")).to_be_visible()
            elif gid == "checkers":
                P, Q = who(".turn-banner .you"); P.locator(".sq:has(.ck.can)").first.click(); P.locator(".sq.dot").first.click()
                expect(Q.locator(".turn-banner .you")).to_be_visible(); shot(Q, f"g-{gid}")
            elif gid == "battleship":
                A.get_by_role("button", name="Ready to battle").click(); shot(B, "g-battleship-setup"); B.get_by_role("button", name="Ready to battle").click()
                P, Q = who(".turn-banner .you"); P.locator(".bs").first.locator(".bs-cell").nth(27).click()
                expect(Q.locator(".turn-banner .you")).to_be_visible(timeout=5000); shot(P, f"g-{gid}")
            elif gid == "ludo":
                P, Q = who(".turn-banner .you"); P.get_by_label("Roll the dice").click(); P.wait_for_timeout(600); shot(P, f"g-{gid}")
            elif gid in ("guess-the-movie", "picture-quiz", "number-puzzles"):
                A.locator(".stage .guess-form input").fill("12"); A.locator(".stage .guess-form button").click(); B.get_by_role("button", name="Skip").click()
                expect(A.locator(".answer-banner")).to_contain_text("It was"); shot(B, f"g-{gid}")
            elif gid in ("hidden-object", "spot-the-difference"):
                A.locator("button.fo").nth(3).click(); A.wait_for_timeout(300); shot(A, f"g-{gid}")
            elif gid == "word-association":
                P, Q = who(".stage .guess-form:not([hidden])"); P.locator(".stage .guess-form input").fill("Sunshine"); P.locator(".stage .guess-form button").click()
                expect(Q.locator(".chain")).to_contain_text("Sunshine"); shot(Q, f"g-{gid}")
            elif gid == "secret-word":
                P, Q = who(".tod-card .kind >> text=Secret word"); P.locator(".stage .guess-form input").fill("you love this a lot"); P.locator(".stage .guess-form button").click()
                expect(Q.locator(".reveal-box")).to_contain_text("you love this"); shot(P, f"g-{gid}")
            elif gid == "mystery-box":
                P, Q = who(".turn-banner .you"); P.locator("button.mbox").nth(5).click(); P.wait_for_timeout(500); shot(Q, f"g-{gid}")
            elif gid == "build-a-story":
                P, Q = who(".stage textarea:visible"); P.locator(".stage textarea").fill("The penguins sold their first croissant to a polar bear."); P.get_by_role("button", name=re.compile("Add to the story")).click()
                expect(Q.locator(".story")).to_contain_text("polar bear"); shot(Q, f"g-{gid}")
            elif gid in ("dream-date", "dream-vacation"):
                A.locator(".choice").first.click(); B.locator(".choice").first.click(); expect(A.locator(".answer-banner")).to_be_visible(); shot(A, f"g-{gid}")
            elif gid == "pong":
                A.wait_for_timeout(1500); box = A.locator("canvas.rt-canvas").bounding_box()
                A.mouse.move(box["x"] + 20, box["y"] + box["height"] - 30); A.mouse.down(); A.mouse.move(box["x"] + box["width"] - 20, box["y"] + box["height"] - 30, steps=10); A.mouse.up()
                A.wait_for_timeout(1200); shot(A, f"g-{gid}"); shot(B, f"g-{gid}-b")
            elif gid == "snake-battle":
                A.wait_for_timeout(1400); A.keyboard.press("ArrowUp"); B.keyboard.press("ArrowDown"); A.wait_for_timeout(900); shot(A, f"g-{gid}")
            elif gid == "whack-a-mole":
                A.wait_for_selector(".hole.up", timeout=6000); A.locator(".hole.up").first.dispatch_event("pointerdown"); A.wait_for_timeout(400); shot(B, f"g-{gid}")
            elif gid == "tap-challenge":
                A.wait_for_selector(".rr-pad.go", timeout=6000)
                for _ in range(12): A.locator(".rr-pad").dispatch_event("pointerdown"); B.locator(".rr-pad").dispatch_event("pointerdown"); A.wait_for_timeout(60)
                A.wait_for_timeout(500); expect(B.locator(".rr-pad small")).to_contain_text(re.compile(r": ([1-9]\d*)")); shot(B, f"g-{gid}")
            elif gid in ("draw-and-guess", "finish-my-drawing", "describe-and-draw"):
                if gid == "draw-and-guess":
                    P, Q = who("h3 >> text=Pick a word to draw"); P.locator(".stage .btn-primary").first.click()
                elif gid == "finish-my-drawing":
                    P, Q = who(".draw-canvas.live")
                else:
                    Q, P = who(".scene-wrap"); Q.locator(".stage .guess-form input").fill("A big pink heart in the top left"); Q.locator(".stage .guess-form button").click()
                expect(P.locator(".draw-canvas.live")).to_be_visible(timeout=5000)
                box = P.locator(".draw-canvas").bounding_box()
                P.mouse.move(box["x"] + 40, box["y"] + 40); P.mouse.down()
                for k in range(1, 12): P.mouse.move(box["x"] + 40 + k * 22, box["y"] + 40 + k * 18)
                P.mouse.up(); P.wait_for_timeout(700)
                inked = Q.evaluate("() => { const c = document.querySelector('.draw-canvas'); const d = c.getContext('2d').getImageData(0, 0, 1000, 1000).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 250 || d[i+1] < 250 || d[i+2] < 250) n++; return n; }")
                assert inked > 500, f"partner canvas shows no strokes ({inked})"
                shot(P, f"g-{gid}"); shot(Q, f"g-{gid}-partner")
            elif gid == "love-libs":
                for pg in (A, B): expect(pg.locator(".lib-fields")).to_be_visible()
                shot(A, "g-love-libs-fill")
                for pg in (A, B): pg.get_by_role("button", name=re.compile("Fill all randomly")).click(); pg.get_by_role("button", name=re.compile("Lock in my words")).click()
                expect(A.locator(".lib-story")).to_be_visible(); A.wait_for_timeout(1500); shot(A, f"g-{gid}")
                A.locator(".rate-btn").nth(2).click(); B.locator(".rate-btn").nth(1).click(); expect(A.locator(".lib-fields")).to_be_visible()
            elif gid == "most-likely-to":
                A.locator(".likely-btn").first.click(); B.locator(".likely-btn").nth(1).click()
                expect(A.locator(".answer-banner")).to_contain_text("both said"); shot(B, f"g-{gid}")
            elif gid == "balloon-pop":
                shot(A, "g-balloon-start")
                for _ in range(20):
                    if A.locator(".forfeit").count(): break
                    P, Q = who(".pump-btn:not([disabled])"); P.locator(".pump-btn").nth(2).click(); P.wait_for_timeout(1100)
                expect(A.locator(".forfeit")).to_be_visible(); expect(B.locator(".forfeit")).to_be_visible(); A.wait_for_timeout(600); shot(A, f"g-{gid}")
            elif gid == "hot-potato":
                P, Q = who(".potato-btn")
                shot(P, "g-hot-potato-hold"); target = P.locator(".potato-ask .big").inner_text()
                P.locator(".potato-btn", has_text=target).dispatch_event("pointerdown")
                expect(Q.locator(".potato-btn").first).to_be_visible(timeout=4000); Q.wait_for_timeout(500); shot(Q, f"g-{gid}")
            elif gid == "tug-of-war":
                A.wait_for_selector(".tug-pad.go", timeout=6000)
                for k in range(30):
                    A.locator(".tug-pad").dispatch_event("pointerdown")
                    if k % 5 == 0: B.locator(".tug-pad").dispatch_event("pointerdown")
                    A.wait_for_timeout(45)
                A.wait_for_timeout(400); expect(A.locator(".tug-rope[data-lean='me']")).to_be_visible(); shot(A, f"g-{gid}"); shot(B, f"g-{gid}-b")
            elif gid == "bluff-battle":
                A.get_by_placeholder("A believable fake answer…").fill("a sparkly noodle"); A.get_by_role("button", name=re.compile("Bluff")).click()
                shot(B, "g-bluff-write")
                B.get_by_placeholder("A believable fake answer…").fill("a sneaky llama"); B.get_by_role("button", name=re.compile("Bluff")).click()
                expect(A.locator(".bluff-opts button")).to_have_count(2); shot(A, "g-bluff-pick")
                A.locator(".bluff-opts button").first.click(); B.locator(".bluff-opts button").first.click()
                expect(A.locator(".answer-banner")).to_be_visible(); shot(A, f"g-{gid}")
            elif gid in ("silly-excuses", "pickup-lines", "caption-this"):
                shot(A, f"g-{gid}-write")
                A.locator(".stage textarea").fill("A raccoon stole my shoes and I had to negotiate"); A.locator(".stage .btn-dark").click()
                B.locator(".stage textarea").fill("I was busy being fabulous, obviously"); B.locator(".stage .btn-dark").click()
                expect(A.locator(".rate-btn")).to_have_count(3); shot(A, f"g-{gid}-rate")
                A.locator(".rate-btn").nth(2).click(); B.locator(".rate-btn").nth(1).click()
                expect(A.locator(".bubble-card .faces")).to_have_count(2); shot(B, f"g-{gid}")
            elif gid == "copycat-zoo":
                P, Q = who(".status-line.you >> text=You start")
                P.locator(".zoo-pad").first.dispatch_event("pointerdown")
                expect(Q.locator(".status-line.you", has_text="copy the chain")).to_be_visible(timeout=5000)
                Q.locator(".zoo-pad").first.dispatch_event("pointerdown")
                expect(Q.locator(".status-line.you", has_text="add ONE more")).to_be_visible(timeout=3000)
                Q.locator(".zoo-pad").nth(2).dispatch_event("pointerdown")
                expect(P.locator(".status-line.you", has_text="Watch")).to_be_visible(timeout=3000); P.wait_for_timeout(500); shot(P, f"g-{gid}"); shot(Q, f"g-{gid}-b")
            print("ok", gid, flush=True)
        except Exception as e:
            A.screenshot(path=f"{OUT}/FAIL-{gid}-A.png"); B.screenshot(path=f"{OUT}/FAIL-{gid}-B.png")
            print("FAIL", gid, str(e).split("\n")[0][:300], flush=True)
        lobby()
    print(json.dumps({"errors": errors, "overflows": overflows}))
    br.close()
