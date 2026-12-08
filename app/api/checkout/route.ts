import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { authenticate } from "@/lib/jwt";
import { determineCurrency } from "@/lib/utils";
import { getPrices } from "@/lib/stripe/prices";
import { getCheckout, createCheckout } from "@/lib/stripe/checkout";

export async function GET(request: Request) {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await authenticate(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const sessionid = new URL(request.url).searchParams.get("session_id") ?? "";
    if (!sessionid.length) return NextResponse.json({ error: "Session ID was not provided." }, { status: 400 });

    try {
        const session = await getCheckout(sessionid);
        return NextResponse.json({ session }, { status: 200 });
    } catch (ex: any) {
        return NextResponse.json({ error: ex.message }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const cookieJar = await cookies();
        const token = cookieJar.get("token")?.value;
        const user = await authenticate(token ?? "");

        if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });
        
        const currency = determineCurrency(user.country);
        const prices = await getPrices(process.env.STRIPE_PRODUCT_ID ?? "", currency);

        if (!prices.length) return NextResponse.json({ error: "Plus subscriptions are currently unavailable. Please try again later." }, { status: 500 });

        const url = await createCheckout(
            new URL(request.url).origin,
            user.stripe_customer_id,
            prices[0].id
        );

        return NextResponse.json({ url }, { status: 200 });
    } catch (ex: any) {
        return NextResponse.json({ error: ex.message }, { status: 500 });
    }
}