import type { Template, TinaField } from "tinacms";

function select(
	name: string,
	label: string,
	choices: Record<string, string>,
	description?: string,
): TinaField {
	return {
		type: "string",
		name,
		label,
		description,
		options: Object.entries(choices).map(([value, label]) => ({
			value,
			label,
		})),
	};
}
// Same rule as the renderer: a slug, or a web address whose last path segment is one.
const usable = (value?: string) =>
	!value?.trim() ||
	/^(https?:\/\/[^/?#]+\/([^?#]*\/)?)?[\w-]+\/*([?#].*)?$/i.test(value.trim());
const validate = (what: string) => ({
	validate: (value?: string) =>
		usable(value) ? undefined : `Paste ${what} link or enter its slug.`,
});
const checkout = (action: string): TinaField => ({
	type: "string",
	name: "link",
	label: "Checkout link",
	required: true,
	description: `${action} Paste a Checkout link or enter its slug.`,
	ui: validate("a Checkout"),
});
const timer = (): TinaField => ({
	type: "string",
	name: "timer",
	label: "Timer slug",
	description: "Deadline timers need your shop's own Plandalf host.",
	ui: validate("a deadline timer"),
});
const mode = () =>
	select(
		"mode",
		"Mode",
		{ inherit: "Site default", live: "Live", test: "Test" },
		"Add your site's address in Plandalf under Settings > Advanced > Test domains and connect a Stripe test account. Without both the checkout is live even when you choose Test.",
	);
export const plandalfTemplates: Template[] = [
	{
		name: "PlandalfBuy",
		label: "Buy button",
		ui: {
			defaultItem: {
				label: "Buy now",
				frame: "modal",
				size: "standard",
				align: "left",
				mode: "inherit",
			},
		},
		fields: [
			checkout("Open a Checkout when someone clicks the button."),
			{ type: "string", name: "label", label: "Button text" },
			select("frame", "Opens as", {
				modal: "Centred box",
				slideout: "Panel from the side",
				bottom: "Sheet from the bottom",
				fullscreen: "Full screen",
			}),
			select("size", "Checkout size", {
				standard: "Standard",
				compact: "Compact",
				wide: "Wide",
				fullscreen: "Full screen",
			}),
			select("align", "Alignment", {
				left: "Left",
				center: "Centre",
				right: "Right",
			}),
			{
				type: "string",
				name: "cssClass",
				label: "CSS class",
				description: "Leave blank for the starter button.",
			},
			timer(),
			mode(),
		],
	},
	{
		name: "PlandalfCheckout",
		label: "Checkout on the page",
		ui: { defaultItem: { mode: "inherit" } },
		fields: [checkout("Show a Checkout directly on the page."), mode()],
	},
	{
		name: "PlandalfTimer",
		label: "Deadline timer",
		ui: { defaultItem: { frame: "inline" } },
		fields: [
			{
				...timer(),
				required: true,
				description:
					"Show a countdown. Deadline timers need your shop's own Plandalf host.",
			},
			select("frame", "Shows as", {
				inline: "In the page",
				bar: "Floating bar",
				banner: "Strip at the top of the page",
			}),
		],
	},
];
