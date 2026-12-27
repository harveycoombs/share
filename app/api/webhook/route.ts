import { NextResponse } from "next/server";

import { getStripeClient } from "@/lib/stripe/stripe";
import { updateUserUpdatedDateByStripeCustomerID, getUserByStripeCustomerID } from "@/lib/users";
import sendEmail, { getTemplate } from "@/lib/email";
import { escapeHTML, getCurrencySymbol } from "@/lib/utils";

export async function POST(request: Request): Promise<NextResponse> {
    const signature = request.headers.get("stripe-signature");

    if (!signature?.length) return NextResponse.json({ error: "Stripe signature was not provided." }, { status: 400 });
    if (!process.env.STRIPE_WEBHOOK_SECRET?.length) return NextResponse.json({ error: "Stripe webhook secret is not configured." }, { status: 500 });

    const stripe = getStripeClient();

    let event;

    try {
        event = await stripe.webhooks.constructEventAsync(await request.text(), signature, process.env.STRIPE_WEBHOOK_SECRET);
    } catch (ex: any) {
        console.error("Webhook signature verification failed:", ex.message);
        return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
    }

    try {
        switch (event.type) {
            case "invoice.created":
                break;
            case "invoice.paid":
                const invoice = event.data.object;

                if (invoice.billing_reason === "subscription_create" || invoice.billing_reason === "subscription_cycle") {
                    const user = await getUserByStripeCustomerID(invoice.customer?.toString() ?? "");

                    const subscribed = invoice.billing_reason === "subscription_create";

                    if (user) {
                        await sendEmail({
                            to: user.email_address,
                            subject: subscribed ? "Share.surf - Subscribed" : "Share.surf - Payment Received",
                            title: subscribed ? "Welcome to Plus" : "Payment Received",
                            html: subscribed
                                ? await getTemplate("subscribed", { name: escapeHTML(user.name) })
                                : await getTemplate("paid", { name: escapeHTML(user.name), amount: `${getCurrencySymbol(invoice.currency)}${(invoice.amount_paid / 100).toFixed(2)}` })
                        }).catch((ex: any) => console.error(ex));
                    }
                }
                break;
            case "invoice.payment_failed":
            case "invoice.payment_action_required":
                break;
            case "checkout.session.completed":
                break;
            case "customer.subscription.created": {
                const { customer } = event.data.object;
                await updateUserUpdatedDateByStripeCustomerID((typeof customer === "string") ? customer : customer.id);
                break;
            }
            case "customer.subscription.deleted": {
                const { customer } = event.data.object;
                const subscriber = await getUserByStripeCustomerID((typeof customer === "string") ? customer : customer.id);

                if (subscriber) {
                    await sendEmail({
                        to: subscriber.email_address,
                        subject: "Share.surf - Unsubscribed",
                        title: "Subscription Cancelled",
                        html: await getTemplate("unsubscribed", { name: escapeHTML(subscriber.name) })
                    }).catch((ex: any) => console.error(ex));
                }
                
                await updateUserUpdatedDateByStripeCustomerID(subscriber.id);
                break;
            }
            case "customer.subscription.updated": {
                const { customer } = event.data.object;
                await updateUserUpdatedDateByStripeCustomerID((typeof customer === "string") ? customer : customer.id);
                break;
            }
        }

        return NextResponse.json({ received: true }, { status: 200 });
    } catch (ex: any) {
        console.log(event.type);
        console.error(ex);

        return NextResponse.json({ error: `Webhook processing failed: ${ex.message}` }, { status: 500 });
    }
}