import { getStripeClient } from "./stripe";

export async function getSubscription(subscriptionid: string) {
    const stripe = getStripeClient();
    const subscription = await stripe.subscriptions.retrieve(subscriptionid);

    return subscription;
}