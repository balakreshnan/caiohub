const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {JSDOM} = require("jsdom");
const {build} = require("../scripts/build");
const origin = "https://www.caiohub.net";
const read = file => fs.readFileSync(path.join(__dirname,"../dist",file),"utf8");

test.before(build);

test("search, user visits and training crawlers can read public pages", () => {
  const directives = read("robots.txt").split(/\r?\n/).filter(line => line && !line.startsWith("#"));
  assert.deepEqual(directives, [
    "User-agent: *", "Allow: /", "Disallow: /api/", "Sitemap: " + origin + "/sitemap.xml"
  ]);
});

test("the sitemap is a connected set of public HTML documents without JavaScript", () => {
  const xml = new JSDOM(read("sitemap.xml"), {contentType:"application/xml"});
  const doc = xml.window.document;
  assert.equal(doc.documentElement.namespaceURI, "http://www.sitemaps.org/schemas/sitemap/0.9");
  const urls = Array.from(doc.querySelectorAll("url > loc"), loc => loc.textContent);
  xml.window.close();
  assert.equal(new Set(urls).size, urls.length);
  const index = read("llms.txt");
  const titles = new Set();
  const descriptions = new Set();
  const links = new Map();
  for (const url of urls) {
    const {pathname} = new URL(url);
    assert.equal(url, origin + pathname);
    assert.match(pathname, /^\/(?:start|about|insights|library(?:\/[\w-]+)?|tools|network(?:\/(?:roundtables|spotlight))?|resource\/[\w-]+)?$/);
    assert.ok(index.includes("(" + url + ")"));
    const page = new JSDOM(read(pathname === "/" ? "index.html" : pathname.slice(1) + ".html"), {url});
    const document = page.window.document;
    assert.equal(document.querySelectorAll("main h1").length, 1, url);
    assert.ok(document.querySelector("main").textContent.trim().length > 140, url);
    assert.equal(document.querySelector('link[rel="canonical"]').href, url);
    assert.equal(document.querySelector('meta[property="og:url"]').content, url);
    const info = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent);
    assert.equal(info.url, url);
    assert.equal(info.name, document.title);
    assert.equal(info.description, document.querySelector('meta[name="description"]').content);
    titles.add(info.name);
    descriptions.add(info.description);
    assert.equal(document.querySelector("#request-form, #queue, #unlock, .receipt"), null);
    const targets = [...document.links].map(a => new URL(a.href)).filter(a => a.origin === origin && !a.hash);
    for (const target of targets) assert.ok(urls.includes(target.href), url + " → " + target.href);
    links.set(url, targets.map(target => target.href));
    for (const asset of document.querySelectorAll('img[src], script[src], link[rel="stylesheet"]')) {
      const resolved = new URL(asset.src || asset.href);
      assert.equal(resolved.origin, origin);
      assert.ok(read(resolved.pathname.slice(1)).length > 0);
    }
    page.window.close();
  }
  const visited = new Set([origin + "/"]);
  for (const url of visited) for (const link of links.get(url)) visited.add(link);
  assert.deepEqual(visited, new Set(urls));
  assert.equal(titles.size, urls.length);
  assert.equal(descriptions.size, urls.length);
  assert.match(read("resource/first-90-days.html"), /Get the mandate in writing/);
  assert.match(read("resource/board-brief.html"), /Decision requested/);
  assert.match(read("library.html"), /balabala76\.medium\.com/);
});
