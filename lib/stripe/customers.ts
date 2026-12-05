import { getStripeClient } from "./stripe";

export async function createCustomer(email: string, name: string, userid: string): Promise<string> {
    const stripe = getStripeClient();

    const { id } = await stripe.customers.create({
        email,
        name,
        metadata: { userid }
    });

    return id;
}