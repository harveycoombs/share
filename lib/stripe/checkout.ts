import { getStripeClient } from "./stripe";

export async function getCheckout(sessionid: string) {
    const stripe = getStripeClient();

    const checkout = await stripe.checkout.sessions.retrieve(sessionid, {
        expand: ["line_items", "subscription"]
    })

    return checkout;
}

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
		line_items: [{ price: priceid, quantity: 1 }],
		...(coupon ? { discounts: [{ coupon }] } : {}),
		success_url: `${base}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
		cancel_url: `${base}/plus`,
	});

	return url ?? "";
}