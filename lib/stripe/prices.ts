import { getStripeClient } from "./stripe";

export async function getPrices(productid: string, currency: string): Promise<any[]> {
    const stripe = getStripeClient();

    const prices = await stripe.prices.list({
        product: productid,
        currency 
    });

    return prices.data;
}