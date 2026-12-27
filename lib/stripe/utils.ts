export function getSubscriptionProductID(subscription: any): string|null|undefined {
    return subscription?.items?.data?.[0]?.plan?.product;
}

export function normaliseCustomerID(customer: any): string {
    return (typeof customer === "string") ? customer ?? "" : customer?.id ?? "";
}