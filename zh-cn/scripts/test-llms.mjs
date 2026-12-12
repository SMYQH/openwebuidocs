import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { load } from "cheerio";

const entryFiles = ["agents.txt", "llms.txt", "llms-full.txt"];
const legacyFiles = new Map([
	["agents-4dc6e43d839b4b37a7e62704c4834ebd.txt", "agents.txt"],
	["llms-1b8c7f68364d84801e67b75ab6b4825f.txt", "llms.txt"],
	["llms-full-06c4a1fcfaa3960bf98fdcfed050f4ee.txt", "llms-full.txt"],
]);

function verifyDiscovery(read, siteUrl) {
	const guide = read("agents.txt");
	const robots = read("robots.txt");
	for (const name of ["llms.txt", "llms-full.txt", "sitemap.xml"]) {
		assert.ok(guide.includes(new URL(name, siteUrl).href), "Missing site link in agents.txt");
	}
	assert.ok(!guide.includes("docs.openwebui.com"), "agents.txt points upstream");
	assert.ok(!guide.includes("/api/search?q="), "agents.txt advertises an unavailable local API");
	assert.ok(robots.includes("Sitemap: " + new URL("sitemap.xml", siteUrl).href), "Wrong robots sitemap URL");
	assert.ok(robots.includes(new URL("agents.txt", siteUrl).href), "Wrong robots agent guide URL");

	const redirects = read("_redirects");
	for (const [legacy, name] of legacyFiles) {
		const target = new URL(name, siteUrl).pathname;
		assert.ok(redirects.includes("/assets/files/" + legacy + " " + target + " 301"),
			"Missing legacy redirect for " + name);
	}
	assert.ok(!/^\/assets\/files\/\S*\*/m.test(redirects), "Legacy download paths must be exact");
}

for (const basePath of ["/", "/manual/"]) {
	const siteUrl = new URL(basePath, "https://docs.fixture.invalid");
	const pageUrl = new URL("guide/overview", siteUrl);
	const fixture = fs.mkdtempSync(path.join(os.tmpdir(), "openwebuidocs-llms-"));
	const write = (name, data) => {
		const destination = path.join(fixture, name);
		fs.mkdirSync(path.dirname(destination), { recursive: true });
		fs.writeFileSync(destination, data, "utf8");
	};
	const read = (name) => fs.readFileSync(path.join(fixture, name), "utf8");

	try {
		write("docs/intro.mdx", "---\nslug: /\n---\n");
		write("docs/guide/overview.md", "# 指南\n");
		const html = (canonical, body) =>
			'<html><head><link rel="canonical" href="' + canonical + '"></head>' +
			'<body><article class="theme-doc-markdown markdown">' + body + "</article></body></html>";
		write("build/index.html", html(siteUrl, "<p>中文首页</p>"));
		write("build/guide/overview/index.html", html(pageUrl, [
			"<h1>中文指南</h1>",
			'<p><a href="https://docs.openwebui.com/">英文原版</a></p>',
			'<p><a href="#setup">同页章节</a></p>',
			'<p><a href="' + siteUrl.pathname + '">返回首页</a></p>',
		].join("")));

		for (const script of ["generate-raw-docs", "generate-search-corpus", "generate-llms-files"]) {
			execFileSync(process.execPath, [fileURLToPath(new URL("./" + script + ".mjs", import.meta.url))], {
				cwd: fixture,
				stdio: "pipe",
			});
		}

		const index = read("build/llms.txt");
		const full = read("build/llms-full.txt");
		assert.ok(index.includes(new URL("llms-full.txt", siteUrl).href));
		assert.ok(index.includes(new URL("sitemap.xml", siteUrl).href));
		assert.ok(index.includes("](" + pageUrl.href + ")"));
		assert.ok(index.includes("](" + siteUrl.href + ")"));
		assert.ok(!index.includes("docs.openwebui.com"));
		assert.ok(index.includes(": 英文原版"));
		assert.ok(!index.includes("/api/search"));
		assert.ok(full.includes("Source: " + siteUrl.href + "\n"));
		assert.ok(full.includes("Source: " + pageUrl.href + "\n"));
		assert.ok(full.includes("[同页章节](" + pageUrl.href + "#setup)"));
		assert.ok(full.includes("[返回首页](" + siteUrl.href + ")"));
		assert.ok(full.includes("[英文原版](https://docs.openwebui.com/)"));
		assert.ok(full.includes("中文首页"));
		assert.ok(full.includes("中文指南"));

		const { docs } = JSON.parse(read("build/search-corpus.json"));
		assert.deepEqual(docs.map((doc) => doc.markdown_url), [
			new URL("index.md", siteUrl).href,
			new URL("guide/overview.md", siteUrl).href,
		]);
		assert.ok(read("build/index.html").includes('href="' + siteUrl.pathname + 'index.md"'));
		verifyDiscovery((name) => read("build/" + name), siteUrl);
		assert.ok(index.includes(new URL("agents.txt", siteUrl).href));
	} finally {
		fs.rmSync(fixture, { recursive: true, force: true });
	}
}

if (process.argv.includes("--build")) {
	const read = (name) => fs.readFileSync(path.join("build", name), "utf8");
	const $ = load(read("index.html"));
	const siteUrl = new URL($('link[rel="canonical"]').attr("href"));
	verifyDiscovery(read, siteUrl);
	for (const name of entryFiles) {
		const links = $(".theme-doc-markdown a").filter((_, link) => $(link).text() === name);
		assert.ok(links.length === 1 && links.attr("href") === new URL(name, siteUrl).pathname,
			"Homepage does not link to the generated " + name);
	}
	const sitemap = load(read("sitemap.xml"), { xml: true });
	const sitemapUrls = new Set(sitemap("loc").map((_, link) => sitemap(link).text()).get());
	const { docs } = JSON.parse(read("search-corpus.json"));
	assert.ok(docs.every((doc) => sitemapUrls.has(doc.url)), "The sitemap omits generated documentation routes");
	const relativePath = (url) => {
		assert.ok(url.startsWith(siteUrl.href), "An export URL points outside the site");
		return decodeURIComponent(new URL(url).pathname.slice(siteUrl.pathname.length));
	};
	for (const url of sitemapUrls) {
		const route = relativePath(url).replace(/\/$/, "");
		assert.ok(fs.existsSync(path.join("build", route, "index.html")) ||
			fs.existsSync(path.join("build", route + ".html")), "A sitemap page is missing from the build");
	}
	for (const doc of docs) {
		for (const url of [doc.markdown_url, doc.text_url]) {
			assert.ok(fs.existsSync(path.join("build", relativePath(url))), "A raw documentation file is missing");
		}
	}
	const headers = read("_headers");
	assert.match(headers, /\/\*\.txt\n\s+Content-Type: text\/plain; charset=utf-8/);
	assert.match(headers, /\/\*\.md\n\s+Content-Type: text\/markdown; charset=utf-8/);
	const assets = path.join("build", "assets", "files");
	if (fs.existsSync(assets)) {
		assert.ok(!fs.readdirSync(assets).some((name) => /^(agents|llms|llms-full)-.*\.txt$/.test(name)),
			"The build contains stale hashed exports");
	}
	console.log("Verified generated downloads and sitemap for " + docs.length + " built pages.");
}

console.log("LLM file generation passed at the root and under a base path.");
