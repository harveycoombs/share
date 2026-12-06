import { authenticate } from "@/lib/jwt";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { getSubscriptions } from "@/lib/stripe/subscriptions";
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