import { NextResponse } from "next/server";

import { getStripeClient } from "@/lib/stripe/stripe";

export async function POST(request: Request): Promise<NextResponse> {
    const signature = request.headers.get("stripe-signature");

    if (!signature?.length) return NextResponse.json({ error: "Stripe signature was not provided." }, { status: 400 });
    if (!process.env.STRIPE_WEBHOOK_SECRET?.length) return NextResponse.json({ error: "Stripe webhook secret is not configured." }, { status: 500 });

    const stripe = getStripeClient();

    let event;

    try {
        event = stripe.webhooks.constructEvent(await request.text(), signature, process.env.STRIPE_WEBHOOK_SECRET);
    } catch (ex: any) {
        console.error("Webhook signature verification failed:", ex.message);
        return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
    }

    try {
        switch (event.type) {
            case "invoice.created":
                break;
            case "invoice.paid":
                break;
            case "invoice.payment_failed":
            case "invoice.payment_action_required":
                break;
            case "checkout.session.completed":
                break;
            case "customer.subscription.created":
                const { id, customer } = event.data.object;
                break;
            case "customer.subscription.deleted":
                break;
        }

        return NextResponse.json({ received: true }, { status: 200 });
    } catch (ex: any) {
        console.log(event.type);
        console.error(ex);

        return NextResponse.json({ error: `Webhook processing failed: ${ex.message}` }, { status: 500 });
    }
}