from playwright.sync_api import sync_playwright
from pathlib import Path
import json
base="http://127.0.0.1:4178"
out=Path("../unified-admin-evidence");out.mkdir(exist_ok=True)
assertions=[]
def check(value,label):
    assert value,label
    assertions.append(label)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path="/tmp/chromium",headless=True,args=["--no-sandbox"])
    ctx=browser.new_context(viewport={"width":1440,"height":960})
    unexpected=[];api=[];errors=[]
    def route_handler(route):
        u=route.request.url
        if not u.startswith(base+"/"):
            unexpected.append(u);route.abort()
        elif "/api/" in u:
            api.append(u);route.abort()
        else:route.continue_()
    ctx.route("**/*",route_handler)
    page=ctx.new_page()
    page.on("pageerror",lambda err:errors.append(str(err)))
    page.goto(base+"/");page.get_by_role("heading",name="رفيق",exact=True).wait_for()
    check(page.locator("select").input_value()=="rafeeq","default Rafeeq")
    check(not page.locator(".fixture-original").count(),"legacy dashboard not mounted before click")
    page.screenshot(path=str(out/"01-desktop-rafeeq.png"),full_page=True)
    page.locator("select").select_option("tellmetoo")
    page.wait_for_url(base+"/tellmetoo")
    check(page.get_by_text("لسه مش متصل",exact=True).is_visible(),"TellMeToo direct switch honest disconnected")
    page.screenshot(path=str(out/"02-desktop-tellmetoo.png"),full_page=True)
    page.reload();check(page.locator("select").input_value()=="tellmetoo","refresh preserves project")
    page.go_back();page.get_by_role("heading",name="رفيق",exact=True).wait_for()
    check(page.locator("select").input_value()=="rafeeq","browser back restores project")
    for project in ["kaffini","cvlineo","readvoxa"]:
        page.locator("select").select_option(project);page.wait_for_url(base+"/"+project)
        check(page.locator("select").input_value()==project,"switch "+project)
    page.get_by_role("button",name="Switch to English").click()
    check(page.locator("html").get_attribute("lang")=="en" and page.locator(".project-workspace").get_attribute("lang")=="en","English workspace language explicit")
    page.locator("select").select_option("rafeeq");page.wait_for_url(base+"/rafeeq")
    page.get_by_role("button",name="Open Rafeeq dashboard").click()
    check(page.locator(".fixture-original").is_visible(),"explicit mount callback only")
    page.get_by_role("button",name="Close").click();check(page.locator("select").input_value()=="rafeeq","close returns to workspace")
    page.goto(base+"/tellmetoo?session=staff");page.get_by_role("heading",name="Project unavailable to this account").wait_for()
    check(not page.locator("select").count(),"staff denied alternate project")
    page.goto(base+"/rafeeq?session=staff");check(page.locator("select option").count()==1,"staff only Rafeeq")
    for role,heading in [("guest","Administration"),("offline","Access verification failed"),("loading","Checking access")]:
        page.goto(base+"/tellmetoo?session="+role);page.get_by_role("heading",name=heading,exact=True).wait_for()
        check(not page.locator("select").count(),role+" does not expose project selector")
    page.goto(base+"/beehive");page.get_by_role("heading",name="Project not found").wait_for()
    check(not page.locator("select").count(),"Beehive excluded")
    mobile=ctx.new_page()
    mobile.set_viewport_size({"width":390,"height":844});mobile.on("pageerror",lambda err:errors.append(str(err)))
    mobile.goto(base+"/tellmetoo")
    if mobile.get_by_role("button",name="التبديل للعربية").is_visible():mobile.get_by_role("button",name="التبديل للعربية").click()
    mobile.get_by_role("heading",name="TellMeToo",exact=True).wait_for()
    check(mobile.evaluate("document.documentElement.scrollWidth<=innerWidth"),"390px no horizontal overflow")
    mobile.screenshot(path=str(out/"03-mobile-tellmetoo.png"),full_page=True)
    mobile.locator("select").select_option("rafeeq");mobile.wait_for_url(base+"/rafeeq")
    check(mobile.evaluate("document.documentElement.scrollWidth<=innerWidth"),"390px Rafeeq no horizontal overflow")
    mobile.screenshot(path=str(out/"04-mobile-rafeeq.png"),full_page=True)
    check(not unexpected,"zero external requests");check(not api,"zero app API reads");check(not errors,"zero browser errors")
    print(json.dumps({"assertions":assertions,"externalRequests":unexpected,"apiRequests":api,"pageErrors":errors},ensure_ascii=False,indent=2))
    browser.close()
