// Render the public routes from the existing app in an empty browser context.
// The build uses local scripts only. It never loads .env.local or calls an API.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const {JSDOM} = require("jsdom");

const origin = "https://www.caiohub.net";
const source = path.join(__dirname, "../public");
const output = path.join(__dirname, "../dist");
const template = fs.readFileSync(path.join(source, "index.html"), "utf8");
const scripts = new Map();

function render(route) {
  const pathname = route === "home" ? "/" : "/" + route;
  const url = origin + pathname;
  const dom = new JSDOM(template, {url, runScripts: "outside-only"});
  try {
    const {document} = dom.window;
    const context = dom.getInternalVMContext();
    const base = document.createElement("base");
    base.href = "/";
    document.head.prepend(base);
    document.body.dataset.page = route;
    dom.window.scrollTo = () => {};
    for (const element of document.querySelectorAll("script[src]")) {
      const file = element.getAttribute("src");
      if (!/^[a-z-]+\.js$/.test(file)) throw new Error("Expected a local script: " + file);
      if (!scripts.has(file)) {
        scripts.set(file, new vm.Script(fs.readFileSync(path.join(source, file), "utf8"), {filename:file}));
      }
      scripts.get(file).runInContext(context);
    }
    if (route !== "home") document.querySelector("#home-page").remove();
    const heading = document.querySelector("main h1");
    if (!heading || document.querySelectorAll("main h1").length !== 1 || /Page not found/.test(document.title)) {
      throw new Error("Invalid public route: " + route);
    }
    const title = document.title;
    const meta = document.querySelector('meta[name="description"]');
    const intro = document.querySelector("main .page-heading p, main .network-hero p");
    if (intro) meta.content = intro.textContent;
    const description = meta.content;
    const canonical = document.createElement("link");
    canonical.rel = "canonical";
    canonical.href = url;
    document.head.append(canonical);
    const image = document.querySelector("main .banner, main .mountains, main .network-hero img");
    for (const [name, content] of Object.entries({
      title, description, url, site_name:"CAIO Hub", type:"website",
      image: image?.src || origin + "/art/hero.webp"
    })) {
      const tag = document.createElement("meta");
      tag.setAttribute("property", "og:" + name);
      tag.content = content;
      document.head.append(tag);
    }
    const graph = document.createElement("script");
    graph.type = "application/ld+json";
    graph.textContent = JSON.stringify({
      "@context":"https://schema.org",
      "@type":route === "about" ? "AboutPage" : "WebPage",
      name:title, url, description, inLanguage:"en",
      isPartOf:{"@type":"WebSite", "@id":origin + "/#website", name:"CAIO Hub", url:origin + "/"},
      author:{"@type":"Person", name:document.querySelector('meta[name="author"]').content,
        sameAs:[...document.querySelectorAll("footer .profiles a")].map(a => a.href)}
    }).replaceAll("<","\\u003c");
    document.head.append(graph);
    // Preserve the default downloadable template for readers without JavaScript.
    const editor = document.querySelector("#template");
    if (editor) editor.defaultValue = editor.value;
    return {route, url, title, description, html:dom.serialize(),
      routes:route === "home" ? vm.runInContext("Array.from(publicPages)", context) : null};
  } finally {
    dom.window.close();
  }
}

function pages() {
  const home = render("home");
  return [home, ...home.routes.filter(route => route !== "home").map(render)];
}

function build() {
  const documents = pages();
  fs.mkdirSync(output, {recursive:true});
  for (const entry of fs.readdirSync(source)) {
    if (entry !== "index.html") fs.cpSync(path.join(source, entry), path.join(output, entry), {recursive:true});
  }
  for (const {route, html} of documents) {
    if (!/^[a-z0-9-]+(?:\/[a-z0-9-]+)?$/.test(route)) throw new Error("Invalid route: " + route);
    const file = path.join(output, (route === "home" ? "index" : route) + ".html");
    fs.mkdirSync(path.dirname(file), {recursive:true});
    fs.writeFileSync(file, html);
  }
  fs.writeFileSync(path.join(output, "sitemap.xml"), [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...documents.map(({url}) => "  <url><loc>" + url + "</loc></url>"), "</urlset>", ""
  ].join("\n"));
  fs.writeFileSync(path.join(output, "llms.txt"), [
    "# CAIO Hub", "", "> " + documents[0].description, "", "## Public pages", "",
    ...documents.map(({url,title,description}) => "- [" + title.replace(/ — CAIO Hub$/, "") + "](" + url + "): " + description), ""
  ].join("\n"));
  console.log("Built " + documents.length + " public CAIO Hub pages for " + origin);
}

if (require.main === module) build();
module.exports = {build};
