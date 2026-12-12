export function rawDocUrl(canonicalUrl, isHome, extension) {
	const url = new URL(canonicalUrl);
	const pagePath = url.pathname.replace(/\/$/, "");
	url.pathname = isHome ? pagePath + "/index." + extension : pagePath + "." + extension;
	return url;
}
