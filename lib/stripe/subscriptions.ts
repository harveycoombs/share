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

export async function updateSubscriptionRenewal(subscriptionid: string, autoRenew: boolean): Promise<void> {
    const stripe = getStripeClient();
    await stripe.subscriptions.update(subscriptionid, { cancel_at_period_end: !autoRenew });
}

export async function cancelSubscription(subscriptionid?: string|null): Promise<void> {
    if (!subscriptionid?.length) return;

    const stripe = getStripeClient();
    await stripe.subscriptions.cancel(subscriptionid);
}