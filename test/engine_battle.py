import asyncio, json, re
from playwright.async_api import async_playwright
MOCK = r"""
window.__p=[];
window.claude={use:async(n)=>n!=='sample'?null:async(i)=>{
  window.__p.push(i);
  const fleet=[...i.matchAll(/^- ([^,\n]+), [A-Z][\w' -]* class \(([^)]*)\)[^\n]*$/gm)].filter(m=>!/COMMANDED BY|SEIZED/.test(m[0])).map(m=>m[1]);
  const out={outcomeId:'x',subject:'Test',body:'Test reply.',speaker:'Commander Test',shipUpdates:[],newCharacters:[]};
  if(i.includes('SITUATION: The fleets move')) out.shipUpdates=fleet.slice(0,2).map(s=>({ship:s,destination:'miriam',speed:'maximum',task:'To Miriam\'s World'}));
  const at=i.match(/Starfleet ships at Miriam's World: ([^(]+) \(/);
  if(at) out.losses=[{ship:at[1].trim(),fate:'destroyed'}];
  const at2=i.match(/Starfleet ships at Miriam's World: [^,]+, ([^(]+) \(/);
  if(at2) out.losses.push({ship:at2[1].trim(),fate:'destroyed'});
  return {text:JSON.stringify(out)};
}};
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":1280,"height":1000})
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.add_init_script(MOCK)
        await pg.goto("file:///home/claude/youaretheadmiral/dist/index.html")
        await pg.evaluate("localStorage.clear(); localStorage.setItem('yata-dev','1')"); await pg.reload(); await pg.wait_for_timeout(600)
        await pg.click(".menu-card:has-text('Engine test') .btn.primary"); await pg.wait_for_timeout(500)
        # Question One
        await pg.locator("textarea").first.fill("Protect D'Noth, watch Miriam's World and the Hrattorians, and learn what each power wants.")
        await pg.click(".loc-btn:has-text(\"D'Noth\")"); await pg.locator(".orbit input").first.check()
        await pg.locator("label.field:has-text('Why here?') textarea").fill("Close to the member world.")
        await pg.locator(".fleet-request textarea").fill("Defend D'Noth and keep the peace.")
        for cat, n, pref in [("Capital",1,"galaxy"),("Cruiser",3,""),("Frigate",2,""),("Science",1,""),("Transport",1,"")]:
            await pg.click(f".add-cats button:has-text('{cat}')")
            line = pg.locator(".req-line").last
            for _ in range(n-1): await line.locator("button[aria-label=More]").click()
            if pref: await line.locator("select").select_option(pref)
            await line.locator("input").fill("Needed")
        await pg.click("button:has-text('Transmit plan')"); await pg.wait_for_timeout(1500)
        for row in await pg.locator(".ship-row").all():
            await row.locator("select").select_option(index=1); await row.locator("input.grow, .grow input").fill("Patrol")
        held = await pg.locator(".waves .sector-note").all_inner_texts()
        print("held back:", held)
        boxes = pg.locator(".wave-pick input")
        print("first-wave choices:", await boxes.count())
        for k in range(4): await boxes.nth(k).check()
        await pg.screenshot(path="/home/claude/shots/eng-q1.png", full_page=True)
        await pg.click("button:has-text('Continue to Question Two')"); await pg.wait_for_timeout(700)
        board = await pg.locator(".board").first.inner_text()
        print("BOARD day 8:\n  " + board.replace("\n","\n  ")[:1400])
        # Courier
        card = pg.locator("section.event:not(.resolved)").first
        await card.locator(".orbit input").first.check()
        courier = (await card.locator(".orbit label").first.inner_text()).split("\n")[0].split(" · ")[0].strip()
        await card.locator("button:has-text('Send orders')").click(); await pg.wait_for_timeout(600)
        tag = await pg.locator(".board li", has_text=courier).first.inner_text()
        print("courier:", courier, "|", tag.replace("\n"," | "))
        # Launch
        card = pg.locator("section.event:not(.resolved)").first
        print("launch facts:", (await card.locator(".facts").inner_text())[:500].replace("\n"," | "))
        await card.locator(".orbit label:has-text('Oppose it') input").check()
        await card.locator("textarea").fill("All ships to Miriam's World at maximum warp.")
        await card.locator("button:has-text('Send orders')").click(); await pg.wait_for_timeout(600)
        print("contacts:", (await pg.locator(".roster.contacts").inner_text()).replace("\n"," | "))
        print("annex flag prompt sees:", "Oppose it" in pg_last(await pg.evaluate("window.__p")))
        # Zero hour
        card = pg.locator("section.event:not(.resolved)").first
        print("zero-hour text:", await card.locator("p").nth(1).inner_text())
        print("zero facts:", (await card.locator(".facts").inner_text()).replace("\n"," | ")[:600])
        await card.locator("textarea").fill("Engage and protect the colony.")
        await card.locator("button:has-text('Send orders')").click(); await pg.wait_for_timeout(700)
        board = await pg.locator(".board").first.inner_text()
        print("BOARD after battle:\n  " + board.replace("\n","\n  ")[:1600])
        st = json.loads(await pg.evaluate("localStorage.getItem('yata-save-engine-test')"))
        print("flags:", {k:v for k,v in st["flags"].items() if k in ("annex","mw-status") or k.startswith("variant")})
        last = [x for x in (await pg.evaluate("window.__p")) if 'SITUATION: Zero hour' in x][-1]
        print("GM prompt has facts/contacts/losses:", "FACTS WORKED OUT BY THE GAME" in last, "OTHER FORCES THE ADMIRAL IS TRACKING" in last, "LOSSES: battle at Miriam's World; at most 1" in last)
        await pg.screenshot(path="/home/claude/shots/eng-end.png", full_page=True)
        print("errs", errs)
        await b.close()
def pg_last(ps): return ps[-1] if ps else ""
asyncio.run(main())
