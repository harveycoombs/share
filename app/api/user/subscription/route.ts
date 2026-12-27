import { decodeJWT } from "@/lib/jwt";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { getSubscriptions, updateSubscriptionRenewal, cancelSubscription } from "@/lib/stripe/subscriptions";
import { getInvoices } from "@/lib/stripe/invoices";

export async function GET() {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const [subscriptions, invoices] = await Promise.all([
        getSubscriptions(user.stripe_customer_id),
        getInvoices(user.stripe_customer_id)
    ]);

    const subscription = subscriptions.length ? subscriptions[0] : null;

    return NextResponse.json({ subscription, invoices, subscriptions, customerid: user.stripe_customer_id }, { status: 200 });
}

export async function PATCH(request: Request) {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const { autoRenew }: any = await request.json();
    if (typeof autoRenew !== "boolean") return NextResponse.json({ error: "One or more fields were not provided." }, { status: 400 });

    try {
        const subscriptions = await getSubscriptions(user.stripe_customer_id);
        const subscription = subscriptions.length ? subscriptions[0] : null;

        if (!subscription) return NextResponse.json({ error: "You do not have an active subscription to update." }, { status: 404 });

        await updateSubscriptionRenewal(subscription.id, autoRenew);
        return NextResponse.json({ success: true }, { status: 200 });
    } catch (ex: any) {
        return NextResponse.json({ error: ex.message }, { status: 500 });
    }
}

export async function DELETE() {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");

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