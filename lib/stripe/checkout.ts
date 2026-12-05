import { getStripeClient } from "./stripe";

export async function createCheckout(
    base: string,
	customerid: string,
	priceid: any,
	coupon?: string,
): Promise<string> {
    const stripe = getStripeClient();

	const { url } = await stripe.checkout.sessions.create({
		mode: "subscription",
		customer: customerid,
		line_items: [{ price_data: priceid, quantity: 1 }],
		...(coupon ? { discounts: [{ coupon }] } : {}),
		success_url: `${base}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
		cancel_url: `${base}/plus`,
	});

	return url ?? "";
}