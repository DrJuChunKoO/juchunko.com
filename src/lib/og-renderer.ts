import type { RenderFunctionInput } from "astro-opengraph-images";
import React from "react";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const h = React.createElement;

const logoPath = path.join(process.cwd(), "public", "favicon.png");
const logoBase64 = `data:image/png;base64,${fs.readFileSync(logoPath).toString("base64")}`;

// Hex equivalents of the light theme tokens in global.css; satori needs plain colors.
const COLOR = {
	background: "#ffffff",
	foreground: "#0c0a09",
	muted: "#79716b",
	border: "#e7e5e4",
};

const PADDING = 72;
const CONTENT_WIDTH = 1200 - PADDING * 2;

type EmojiSet = {
	width: number;
	height: number;
	icons: Record<string, { body: string; width?: number; height?: number }>;
	aliases: Record<string, { parent: string }>;
	chars: Record<string, string>;
};
const noto: EmojiSet = createRequire(path.join(process.cwd(), "package.json"))("@iconify/json/json/noto.json");

/** Returns the Noto Emoji artwork as a data URI, or null for symbols that are plain text, such as "₿". */
function getEmojiImage(emoji: string): string | null {
	const codepoints = Array.from(emoji, (char) => char.codePointAt(0)!.toString(16)).filter((code) => code !== "fe0f");
	const name = noto.chars[codepoints.join("-")];
	const icon = noto.icons[name] ?? noto.icons[noto.aliases[name]?.parent];
	if (!icon) return null;
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${icon.width ?? noto.width} ${icon.height ?? noto.height}">${icon.body}</svg>`;
	return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/** Picks the largest size that keeps the title on one line, else a size that wraps to two. */
function getTitleSize(title: string): number {
	// Approximate advance widths, with the -0.025em tracking already subtracted.
	const widthInEm = Array.from(title).reduce((sum, char) => sum + (char.codePointAt(0)! >= 0x2e80 ? 0.975 : 0.52), 0);
	return [104, 92, 80, 66].find((size) => widthInEm * size <= CONTENT_WIDTH) ?? (widthInEm * 76 <= CONTENT_WIDTH * 1.8 ? 76 : 66);
}

function renderEmojiTab(emoji: string) {
	const image = getEmojiImage(emoji);
	return h(
		"div",
		{
			style: {
				position: "absolute",
				top: 0,
				right: PADDING,
				display: "flex",
				alignItems: "flex-end",
				justifyContent: "center",
				width: 128,
				height: 184,
				paddingBottom: 26,
				boxSizing: "border-box",
				borderRadius: "0 0 28px 28px",
				backgroundImage: "linear-gradient(180deg, #f3f4f6 0%, #e5e7eb 100%)",
			},
		},
		image
			? h("img", { src: image, width: 76, height: 76 })
			: h("span", { style: { fontSize: 68, lineHeight: 1.1, fontWeight: 700, color: COLOR.foreground } }, emoji),
	);
}

export async function customRenderer({ title, description, pathname, document }: RenderFunctionInput): Promise<React.ReactNode> {
	// Astro passes page pathnames without a leading slash, e.g. "en/act/foo/".
	const isEnglish = /^\/?en(\/|$)/.test(pathname);
	const siteName = isEnglish ? "Ju Chun Ko" : "科技立委葛如鈞．寶博士";
	const section = document.querySelector('meta[property="article:section"]')?.getAttribute("content");
	const emoji = document.querySelector("[data-page-emoji]")?.textContent?.trim();

	return h(
		"div",
		{
			style: {
				position: "relative",
				display: "flex",
				flexDirection: "column",
				boxSizing: "border-box",
				width: "100%",
				height: "100%",
				padding: `${PADDING}px ${PADDING}px 0`,
				fontFamily: "'TikTok Sans', 'Noto Sans TC', sans-serif",
				backgroundColor: COLOR.background,
				color: COLOR.foreground,
			},
		},
		emoji ? renderEmojiTab(emoji) : null,
		h(
			"div",
			{ style: { display: "flex", flexDirection: "column", flex: 1, justifyContent: "flex-end", paddingBottom: 52 } },
			section ? h("span", { style: { fontSize: 30, fontWeight: 700, color: COLOR.muted, marginBottom: 20 } }, section) : null,
			h(
				"h1",
				{
					style: {
						margin: 0,
						fontSize: getTitleSize(title),
						fontWeight: 700,
						lineHeight: 1.15,
						letterSpacing: "-0.025em",
						textWrap: "balance",
					},
				},
				title,
			),
			description
				? h(
						"p",
						{ style: { display: "block", margin: "24px 0 0", fontSize: 30, lineHeight: 1.5, lineClamp: 2, color: COLOR.muted } },
						description,
					)
				: null,
		),
		h(
			"div",
			{
				style: {
					display: "flex",
					alignItems: "center",
					justifyContent: "space-between",
					height: 104,
					borderTop: `2px solid ${COLOR.border}`,
				},
			},
			h(
				"div",
				{ style: { display: "flex", alignItems: "center" } },
				h("img", { src: logoBase64, width: 40, height: 40, style: { borderRadius: 8, marginRight: 16 } }),
				h("span", { style: { fontSize: 28, fontWeight: 700 } }, siteName),
			),
			h("span", { style: { fontSize: 24, color: COLOR.muted } }, "The Plurality is here."),
		),
	);
}
