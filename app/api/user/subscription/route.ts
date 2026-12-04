import { authenticate } from "@/lib/jwt";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { getSubscription } from "@/lib/stripe/subscriptions";
import { getInvoices } from "@/lib/stripe/invoices";

export async function GET() {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await authenticate(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const subscription = await getSubscription(user.stripe_subscription_id);
    const invoices = await getInvoices(user.stripe_customer_id);

    return NextResponse.json({ subscription, invoices }, { status: 200 });
}