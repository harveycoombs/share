import { authenticate } from "@/lib/jwt";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { getSubscriptions, cancelSubscription } from "@/lib/stripe/subscriptions";
import { getInvoices } from "@/lib/stripe/invoices";

export async function GET() {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await authenticate(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const subscriptions = await getSubscriptions(user.stripe_customer_id);
    const subscription = subscriptions.length ? subscriptions[0] : null;

    const invoices = await getInvoices(user.stripe_customer_id);
    return NextResponse.json({ subscription, invoices, subscriptions, customerid: user.stripe_customer_id }, { status: 200 });
}

export async function PATCH() {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await authenticate(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });
}

export async function DELETE() {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await authenticate(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    try {
        const subscriptions = await getSubscriptions(user.stripe_customer_id);
        const subscription = subscriptions.length ? subscriptions[0] : null;

        if (!subscription) return NextResponse.json({ error: "You do not have an active subscription to cancel." }, { status: 404 });

        await cancelSubscription(subscription.id);
        return NextResponse.json({ success: true }, { status: 200 });
    } catch (ex: any) {
        return NextResponse.json({ error: ex.message }, { status: 500 });
    }
}