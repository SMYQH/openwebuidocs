import fs from "node:fs";
import path from "node:path";

const BUILD_DIR = "build";
const CORPUS_PATH = path.join(BUILD_DIR, "search-corpus.json");
const LLMS_PATH = path.join(BUILD_DIR, "llms.txt");
const LLMS_FULL_PATH = path.join(BUILD_DIR, "llms-full.txt");

function normalizeWhitespace(text) {
	return text.replace(/\s+/g, " ").trim();
}

function truncate(text, maxLength) {
	if (text.length <= maxLength) {
		return text;
	}

	return `${text.slice(0, maxLength - 1).trimEnd()}...`;
}

function cleanMarkdownInline(text) {
	return normalizeWhitespace(
		text
			.replace(/!\[[^\]]*]\([^)]+\)/g, "")
			.replace(/\[([^\]]+)]\([^)]+\)/g, "$1")
			.replace(/[*_`]/g, "")
	);
}

function descriptionFor(content) {
	const lines = content
		.split("\n")
		.map((line) => line.trim())
		.filter(Boolean)
		.filter((line) => !line.startsWith("#"))
		.filter((line) => !line.startsWith("Source:"))
		.filter((line) => !line.startsWith(":::"))
		.filter((line) => !line.startsWith("import "));

	const firstUsefulLine = lines.find((line) => !line.startsWith("|")) || "";
	return truncate(cleanMarkdownInline(firstUsefulLine), 180);
}

if (!fs.existsSync(CORPUS_PATH)) {
	throw new Error("Run `npm run build` before generating llms files.");
}

const { docs } = JSON.parse(fs.readFileSync(CORPUS_PATH, "utf8"));
const homepage = docs.find((doc) => doc.path === "/");
if (!homepage) {
	throw new Error("The search corpus is missing the documentation homepage.");
}
const siteUrl = homepage.url;
const agentsUrl = new URL("agents.txt", siteUrl);
const indexUrl = new URL("llms.txt", siteUrl);
const fullUrl = new URL("llms-full.txt", siteUrl);
const sitemapUrl = new URL("sitemap.xml", siteUrl);
const homepageDownloads = "For the homepage, use " + homepage.markdown_url + " or " + homepage.text_url + ".";

const generatedAt = new Date().toISOString();
const llmsLines = [
	"# Open WebUI Docs",
	"",
	"Machine-readable entry points to this documentation:",
	"",
	"- " + agentsUrl.href + " - guide to the machine-readable files.",
	"- " + indexUrl.href + " - curated index of every docs page with short descriptions.",
	"- " + fullUrl.href + " - every docs page concatenated into a single Markdown file.",
	"- " + sitemapUrl.href + " - canonical HTML page discovery.",
	"",
	"Remove a trailing slash before appending `.md` for Markdown or `.txt` for plain text.",
	homepageDownloads,
	"When citing sources, use the canonical HTML URLs in the page index.",
	"",
	`Generated: ${generatedAt}`,
	"",
	"## Pages",
	"",
];

for (const doc of docs) {
	llmsLines.push(
		`- [${cleanMarkdownInline(doc.title)}](${doc.url}): ${descriptionFor(doc.content)}`
	);
}

fs.writeFileSync(LLMS_PATH, `${llmsLines.join("\n")}\n`);

const fullLines = [
	"# Open WebUI Docs Full Corpus",
	"",
	"Every docs page concatenated into a single Markdown file.",
	"When citing sources, cite canonical HTML URLs.",
	"",
	`Generated: ${generatedAt}`,
	"",
];

for (const doc of docs) {
	fullLines.push("---", "", doc.content.trim(), "");
}

fs.writeFileSync(LLMS_FULL_PATH, `${fullLines.join("\n")}\n`);

const agentsLines = [
	"# Open WebUI Docs",
	"",
	"Machine-readable guides for the Simplified Chinese documentation.",
	"",
	"- Page index: " + indexUrl.href,
	"- Full Markdown corpus: " + fullUrl.href,
	"- Sitemap: " + sitemapUrl.href,
	"",
	"Remove a trailing slash before appending `.md` for Markdown or `.txt` for plain text.",
	homepageDownloads,
	"When citing a page, use its canonical HTML URL from the page index.",
	"",
];
fs.writeFileSync(path.join(BUILD_DIR, "agents.txt"), agentsLines.join("\n"), "utf8");

const robotsLines = [
	"User-agent: *",
	"Allow: /",
	"",
	"Sitemap: " + sitemapUrl.href,
	"",
	"# AI agents: see " + agentsUrl.href + " or " + indexUrl.href + ".",
	"",
];
fs.writeFileSync(path.join(BUILD_DIR, "robots.txt"), robotsLines.join("\n"), "utf8");

const redirects = [
	"/assets/files/agents-4dc6e43d839b4b37a7e62704c4834ebd.txt " + agentsUrl.pathname + " 301",
	"/assets/files/llms-1b8c7f68364d84801e67b75ab6b4825f.txt " + indexUrl.pathname + " 301",
	"/assets/files/llms-full-06c4a1fcfaa3960bf98fdcfed050f4ee.txt " + fullUrl.pathname + " 301",
	"",
];
fs.writeFileSync(path.join(BUILD_DIR, "_redirects"), redirects.join("\n"), "utf8");

console.log(`Generated machine-readable entry points for ${docs.length} docs pages.`);
