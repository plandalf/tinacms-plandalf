"use client";
import { createContext, type ReactNode, useContext, useEffect } from "react";

type Settings = { host?: string; mode?: "live" | "test"; sitewide?: boolean };
const Shop = createContext<Settings>({});
function source(host: unknown = "admin.plandalf.dev") {
	return typeof host === "string" &&
		host.length <= 253 &&
		/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+plandalf\.dev$/i.test(host)
		? `https://${host.toLowerCase()}/js/plandalf-sdk.js`
		: "";
}
function useSDK(src: string) {
	useEffect(() => {
		if (
			!src ||
			document.querySelector(`script[data-plandalf-sdk],script[src="${src}"]`)
		)
			return;
		const script = document.createElement("script");
		script.async = true;
		script.src = src;
		script.dataset.plandalfSdk = "";
		document.head.append(script);
	}, [src]);
}
export function PlandalfProvider({
	children,
	host,
	mode,
	sitewide,
}: Settings & { children: ReactNode }) {
	useSDK(sitewide === true ? source(host) : "");
	return <Shop.Provider value={{ host, mode }}>{children}</Shop.Provider>;
}
function clean(v: unknown) {
	return typeof v === "string" ? v.trim() : "";
}
function slug(v: unknown) {
	let s = clean(v);
	if (/^https?:\/\//i.test(s)) {
		try {
			s = new URL(s).pathname.replace(/\/+$/, "").split("/").pop() || "";
		} catch {
			return "";
		}
	}
	return /^[a-z0-9_-]+$/i.test(s) ? s : "";
}
function choice(v: unknown, ...options: string[]) {
	return typeof v === "string" && options.includes(v) ? v : options[0];
}
function useElement(value: unknown, override?: string) {
	const shop = useContext(Shop);
	const src = source(shop.host);
	const id = src && slug(value);
	useSDK(id ? src : "");
	return {
		id,
		mode:
			override === "live" || override === "test"
				? override
				: shop.mode === "test"
					? "test"
					: "live",
	};
}
type Checkout = { link?: string; mode?: string };
type Timer = { timer?: string; frame?: string };
type Buy = Checkout &
	Timer & { label?: string; align?: string; size?: string; cssClass?: string };
function PlandalfBuy(p: Buy) {
	const { id, mode } = useElement(p.link, p.mode);
	if (!id) return null;
	const frame = choice(p.frame, "modal", "slideout", "bottom", "fullscreen");
	const size = choice(p.size, "standard", "compact", "wide", "fullscreen");
	const timer = slug(p.timer) || undefined;
	const css = clean(p.cssClass);
	return (
		<div
			style={{
				margin: "1em 0",
				textAlign:
					p.align === "right" || p.align === "center" ? p.align : "left",
			}}
		>
			<button
				key={[id, mode, frame, size, timer].join(":")}
				type="button"
				className={css || "btn btn-primary"}
				style={
					css
						? undefined
						: {
								float: "none",
								background: "#12645d",
								color: "white",
								padding: ".7em 1.3em",
								border: 0,
								borderRadius: 4,
								cursor: "pointer",
							}
				}
				data-plandalf-present={id}
				data-plandalf-mode={mode}
				data-plandalf-frame={frame}
				data-plandalf-size={size}
				data-plandalf-apply-promo={timer}
			>
				{clean(p.label) || "Buy now"}
			</button>
		</div>
	);
}
// React owns the host element. The SDK owns its children, including during hydration.
const mount = {
	suppressHydrationWarning: true,
	dangerouslySetInnerHTML: { __html: "" },
};
function PlandalfCheckout(p: Checkout) {
	const { id, mode } = useElement(p.link, p.mode);
	return id ? (
		<div
			key={`${id}:${mode}`}
			style={{ isolation: "isolate", width: "100vw", maxWidth: "100%" }}
			data-plandalf-mount={id}
			data-plandalf-mode={mode}
			{...mount}
		/>
	) : null;
}
function PlandalfTimer(p: Timer) {
	const { id } = useElement(p.timer);
	const frame = choice(p.frame, "inline", "bar", "banner");
	return id ? (
		<div
			key={`${id}:${frame}`}
			data-plandalf-promo={id}
			data-plandalf-frame={frame}
			style={frame === "inline" ? undefined : { display: "contents" }}
			{...mount}
		/>
	) : null;
}
export const plandalfComponents = {
	PlandalfBuy,
	PlandalfCheckout,
	PlandalfTimer,
};
