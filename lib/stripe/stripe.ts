import Stripe from "stripe";

let client: Stripe | undefined;

export function getStripeClient(): Stripe {
    if (!process.env.STRIPE_SECRET_KEY?.length) throw new Error("Stripe secret key is missing.");

    if (!client) {
        client = new Stripe(process.env.STRIPE_SECRET_KEY);
    }

    return client;
}