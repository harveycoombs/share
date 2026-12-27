import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { decodeJWT } from "@/lib/jwt";
import { determineCurrency } from "@/lib/utils";
import { getPrices } from "@/lib/stripe/prices";
import { getCheckout, createCheckout } from "@/lib/stripe/checkout";
import { createCustomer } from "@/lib/stripe/customers";
import { getSubscriptions } from "@/lib/stripe/subscriptions";
import { getSubscriptionProductID } from "@/lib/stripe/utils";
import { getUserStripeCustomerID, updateUserStripeCustomerID } from "@/lib/users";

export async function GET(request: Request) {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const sessionid = new URL(request.url).searchParams.get("session_id") ?? "";
    if (!sessionid.length) return NextResponse.json({ error: "Session ID was not provided." }, { status: 400 });

    try {
        const session = await getCheckout(sessionid);
        const customerid = await getUserStripeCustomerID(user.user_id);

        if (session.customer != customerid) return NextResponse.json({ error: "You do not have permission to access this checkout session." }, { status: 401 });

        return NextResponse.json({ session }, { status: 200 });
    } catch (ex: any) {
        return NextResponse.json({ error: ex.message }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const cookieJar = await cookies();
        const token = cookieJar.get("token")?.value;
        const user = await decodeJWT(token ?? "");

        if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });
        
        const subscriptions = await getSubscriptions(user.stripe_customer_id, { status: "active" });
        if (getSubscriptionProductID(subscriptions?.[0]) === process.env.STRIPE_PRODUCT_ID) return NextResponse.json({ error: "You already have an active subscription." }, { status: 409 });

        const currency = determineCurrency(user.country);
        const prices = await getPrices(process.env.STRIPE_PRODUCT_ID ?? "", currency);

        if (!prices.length) return NextResponse.json({ error: "Plus subscriptions are currently unavailable. Please try again later." }, { status: 500 });

        let customerid = user.stripe_customer_id || await getUserStripeCustomerID(user.user_id);

        if (!customerid?.length) {
            customerid = await createCustomer(user.email_address, user.name, user.user_id);
            const updated = await updateUserStripeCustomerID(user.user_id, customerid);

            if (!updated) throw new Error("Unable to set customer ID");
        }

        const url = await createCheckout(
            new URL(request.url).origin,
            customerid,
            prices[0].id
        );

        return NextResponse.json({ url }, { status: 200 });
    } catch (ex: any) {
        return NextResponse.json({ error: ex.message }, { status: 500 });
    }
}