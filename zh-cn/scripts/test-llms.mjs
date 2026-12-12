import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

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
	} finally {
		fs.rmSync(fixture, { recursive: true, force: true });
	}
}

console.log("LLM file generation passed at the root and under a base path.");
