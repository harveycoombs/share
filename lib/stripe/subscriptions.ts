import { getStripeClient } from "./stripe";

export async function getSubscriptions(customerid?: string|null, filters: any = {}): Promise<any[]> {
    if (!customerid?.length) return [];

    const stripe = getStripeClient();
    const subscriptions = await stripe.subscriptions.list({ customer: customerid, ...filters });

    return subscriptions.data;
}

export async function getSubscription(subscriptionid?: string|null) {
    if (!subscriptionid?.length) return null;

    const stripe = getStripeClient();
    const subscription = await stripe.subscriptions.retrieve(subscriptionid);

    return subscription;
}