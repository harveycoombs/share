import { getStripeClient } from "./stripe";

export async function getInvoices(customerid?: string|null): Promise<any[]> {
    if (!customerid?.length) return [];

    const stripe = getStripeClient();
    const invoices = await stripe.invoices.list({ customer: customerid });

    return invoices.data;
}

export async function getInvoice(invoiceid: string): Promise<any> {
    if (!invoiceid?.length) return null;

    const stripe = getStripeClient();
    const invoice = await stripe.invoices.retrieve(invoiceid);

    return invoice;
}