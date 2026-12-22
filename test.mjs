import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parseMDX, serializeMDX } from "@tinacms/mdx";
import { Window } from "happy-dom";
import { act, createElement as h } from "react";
import { renderToString as render } from "react-dom/server";
import {
	plandalfComponents as components,
	PlandalfProvider as Provider,
} from "./build/index.js";
import { plandalfTemplates as templates } from "./build/schema.js";

const {
	PlandalfBuy: Buy,
	PlandalfCheckout: Checkout,
	PlandalfTimer: Timer,
} = components;
test("Tina saves every option twice without drift", () => {
	const field = { name: "body", type: "rich-text", isBody: true, templates };
	const identity = (x) => x;
	const file = readFileSync(new URL("./fixture.mdx", import.meta.url), "utf8");
	let saved = file;
	for (let i = 0; i < 2; i++) {
		const tree = parseMDX(saved, field, identity);
		assert.deepEqual(
			tree.children.slice(2).map((x) => x.name),
			Object.keys(components),
		);
		for (const [index, t] of templates.entries()) {
			assert.deepEqual(
				Object.keys(tree.children[index + 2].props),
				t.fields.map((f) => f.name),
			);
		}
		saved = serializeMDX(tree, field, identity);
		assert.equal(saved, file);
	}
});
test("labels and options", () => {
	assert.deepEqual(
		templates.map((t) => t.label),
		["Buy button", "Checkout on the page", "Deadline timer"],
	);
	assert.deepEqual(
		[
			...new Set(
				templates.flatMap((t) =>
					t.fields.flatMap((f) => f.options?.map((o) => o.label) ?? []),
				),
			),
		],
		[
			"Centred box",
			"Panel from the side",
			"Sheet from the bottom",
			"Full screen",
			"Standard",
			"Compact",
			"Wide",
			"Left",
			"Centre",
			"Right",
			"Site default",
			"Live",
			"Test",
			"In the page",
			"Floating bar",
			"Strip at the top of the page",
		],
	);
});
test("host, slug, timer and markup validation", () => {
	for (const host of [
		"plandalf.dev",
		"bad.plandalf.dev.evil",
		"-bad.plandalf.dev",
		"a..plandalf.dev",
		"a.plandalf.dev/",
		`${"a".repeat(64)}.plandalf.dev`,
		null,
		{},
	])
		assert.equal(render(h(Provider, { host }, h(Buy, { link: "ok" }))), "");
	for (const link of [
		"https://example.org/",
		"javascript:alert(1)",
		"a?b",
		'"><script>',
		42,
		{},
	]) {
		assert.equal(render(h(Checkout, { link })), "");
		assert.equal(render(h(Timer, { timer: link })), "");
	}
	const html = render(
		h(
			Provider,
			{ mode: "test" },
			h(Buy, {
				link: "https://example.org/a/x-Y_1/?bad=1#f",
				label: "<script>",
				cssClass: '" onclick="bad',
				frame: "constructor",
				size: "evil",
				timer: "bad value",
			}),
		),
	);
	assert.match(
		html,
		/present="x-Y_1" data-plandalf-mode="test" data-plandalf-frame="modal" data-plandalf-size="standard"/,
	);
	assert.match(html, /&lt;script&gt;/);
	assert.doesNotMatch(html, /onclick="|apply-promo|evil/);
	assert.match(render(h(Buy, { link: "abc" })), /float:none/);
	assert.match(
		render(h(Timer, { timer: "abc", frame: "banner" })),
		/display:contents/,
	);
	assert.match(
		render(
			h(Provider, { mode: "test" }, h(Checkout, { link: "abc", mode: "live" })),
		),
		/mode="live"/,
	);
});
test("hydrate SDK children and revisit a route with one async script", async () => {
	const win = new Window({
		settings: {
			disableJavaScriptFileLoading: true,
			disableJavaScriptEvaluation: true,
		},
	});
	Object.assign(globalThis, {
		window: win,
		document: win.document,
		IS_REACT_ACT_ENVIRONMENT: true,
	});
	const { hydrateRoot } = await import("react-dom/client");
	const container = document.body.appendChild(document.createElement("main"));
	const page = () =>
		h(
			Provider,
			{},
			h(Checkout, { link: "abc" }),
			h(Timer, { timer: "xyz" }),
			h(Buy, { link: "abc" }),
		);
	container.innerHTML = render(page());
	const mounts = Array.from(
		container.querySelectorAll("[data-plandalf-mount],[data-plandalf-promo]"),
	);
	for (const el of mounts) el.textContent = "SDK";
	let root;
	await act(async () => {
		root = hydrateRoot(container, page());
	});
	const show = async (el) => act(async () => root.render(el));
	await show(page());
	for (const el of mounts)
		assert.ok(el.isConnected && el.textContent === "SDK");
	assert.equal(
		document.scripts[0].src,
		"https://admin.plandalf.dev/js/plandalf-sdk.js",
	);
	assert.ok(document.scripts[0].async);
	const first = container.querySelector("button");
	await show(null);
	await show(page());
	assert.notEqual(container.querySelector("button"), first);
	assert.equal(
		container.querySelector("button").dataset.plandalfPresent,
		"abc",
	);
	assert.equal(document.scripts.length, 1);
	await show(null);
	document.scripts[0].remove();
	await show(h(Provider, {}));
	assert.equal(document.scripts.length, 0);
	await show(h(Provider, { sitewide: true, host: "shop.plandalf.dev" }));
	assert.equal(
		document.scripts[0].src,
		"https://shop.plandalf.dev/js/plandalf-sdk.js",
	);
	await act(async () => root.unmount());
	await win.happyDOM.close();
});

test("link check in the editor", () => {
	for (const template of templates)
		for (const field of template.fields.filter((f) => f.ui?.validate)) {
			for (const ok of [
				"",
				undefined,
				"abc_2-x",
				" abc ",
				"https://a.plandalf.dev/o/abc/?x=1#y",
			])
				assert.equal(field.ui.validate(ok), undefined, String(ok));
			for (const bad of [
				"my course!",
				"https://a.plandalf.dev/",
				"https://a.plandalf.dev",
				"a/b",
			])
				assert.match(
					field.ui.validate(bad),
					/^Paste a .* link or enter its slug\.$/,
					bad,
				);
		}
	assert.equal(
		templates.flatMap((t) => t.fields).filter((f) => f.ui?.validate)
			.length,
		4,
	);
});
