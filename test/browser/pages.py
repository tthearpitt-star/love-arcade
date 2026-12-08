"""Second browser pass: profile, shop purchase, settings, achievements, and a
guest upgrading to a full account from inside the room."""
import sys, json, re
from playwright.sync_api import sync_playwright, expect
BASE, OUT = sys.argv[1], sys.argv[2]
CREDS = json.load(open(f"{OUT}/creds.json"))
errors = []
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    phone = dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    ca, cb = browser.new_context(**phone), browser.new_context(**phone)
    for c in (ca, cb): c.add_init_script("localStorage.setItem('la:age18', 'true')")
    A = ca.new_page(); B = cb.new_page()
    for n, pg in (("A", A), ("B", B)):
        pg.on("console", lambda m, n=n: errors.append(f"[{n}] {m.text}") if m.type == "error" else None)
        pg.on("pageerror", lambda e, n=n: errors.append(f"[{n}] {e}"))
    A.goto(BASE + "/login"); A.locator("#email").fill(CREDS["email"]); A.locator("#password").fill(CREDS["password"])
    A.get_by_role("button", name="Sign in").click(); A.wait_for_url("**/home")
    A.goto(BASE + "/profile"); expect(A.locator(".profile-hero")).to_be_visible(); A.wait_for_timeout(500)
    A.screenshot(path=f"{OUT}/40-profile.png")
    A.get_by_role("tab", name="Shop").click(); A.wait_for_timeout(300)
    A.locator(".shop-item", has_text="Ribbon Bow").get_by_role("button").click()
    expect(A.locator(".shop-item", has_text="Ribbon Bow")).to_contain_text("Equipped")
    A.wait_for_timeout(400); A.screenshot(path=f"{OUT}/41-shop.png")
    A.get_by_role("tab", name="Matches").click(); A.wait_for_timeout(300); A.screenshot(path=f"{OUT}/42-matches.png")
    A.goto(BASE + "/achievements"); A.wait_for_timeout(600); A.screenshot(path=f"{OUT}/43-achievements.png")
    A.goto(BASE + "/settings"); A.wait_for_timeout(400); A.screenshot(path=f"{OUT}/44-settings.png")
    A.locator(".topbar .icon-btn[aria-label^='Notifications']").click(); A.wait_for_timeout(500); A.screenshot(path=f"{OUT}/45-notifications.png")
    A.keyboard.press("Escape")
    # New room, guest joins by CODE (not link), then upgrades to an account
    A.goto(BASE + "/room/create"); A.get_by_role("button", name=re.compile("Create private room")).click()
    expect(A.locator(".modal input")).to_be_visible(); code = A.locator(".room-code .code-text").inner_text(); A.keyboard.press("Escape")
    B.goto(BASE + "/join"); B.locator("#code").fill(code.replace("LA-", "").lower()); B.get_by_role("button", name="Find room").click()
    expect(B.get_by_role("heading", name=re.compile("invited you"))).to_be_visible()
    B.locator("#nick").fill(f"Robin{CREDS['run']}"); B.get_by_role("button", name=re.compile("Join as guest")).click()
    expect(A.locator(".players")).to_contain_text("Robin")
    B.goto(BASE + "/home"); expect(B).to_have_url(re.compile("/room/"))  # guests are kept in their room
    B.get_by_label("Room menu").click(); B.get_by_role("button", name=re.compile("Save my progress")).click()
    B.locator(".modal input[type=email]").fill(f"robin{CREDS['run']}@example.com"); B.locator(".modal input[type=password]").fill("robinpass1")
    B.wait_for_timeout(300); B.screenshot(path=f"{OUT}/46-guest-upgrade.png")
    B.locator(".modal").get_by_role("button", name="Create account").click()
    expect(B.locator(".toast.success").last).to_contain_text("Account created", timeout=5000)
    B.goto(BASE + "/home"); expect(B.get_by_role("heading", name=re.compile("Hey Robin"))).to_be_visible()
    B.wait_for_timeout(400); B.screenshot(path=f"{OUT}/47-upgraded-home.png")
    print(json.dumps({"errors": errors}))
    browser.close()
