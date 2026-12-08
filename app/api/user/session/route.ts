import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { decodeJWT} from "@/lib/jwt";
import { getUserByEmailAddress, verifyCredentials, getUserTOTPSecret } from "@/lib/users";
import { encodeJWT } from "@/lib/jwt";
import { getFileMetadata } from "@/lib/storage";
import { getSubscriptions } from "@/lib/stripe/subscriptions";
import { createCustomer } from "@/lib/stripe/customers";
import { geolocateIP } from "@/lib/utils";

export async function GET(_: Request): Promise<NextResponse> {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value ?? "";
    const user = await decodeJWT(token);

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    return NextResponse.json({ user });
}

export async function POST(request: Request): Promise<NextResponse> {
    try {
        const { email, password }: any = await request.json();

        if (!email?.length) return NextResponse.json({ error: "One or more fields were not provided." }, { status: 400 });

        const user = await getUserByEmailAddress(email);

        if (!user) return NextResponse.json({ error: "User not found.", destination: `/signup?email=${encodeURIComponent(email)}` }, { status: 404 });

        const success = await verifyCredentials(email, password);
        if (!success) return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });

        const TOTPSecret = await getUserTOTPSecret(email);

        if (TOTPSecret?.length) {
            const response = NextResponse.json({ success: true, destination: "/mfa" }, { status: 200 });
            const signedEmail = await encodeJWT({ email: user.email_address });

            response.cookies.set("email", signedEmail, {
                httpOnly: true,
                secure: true,
                maxAge: 3600
            });
        
            return response;
        }

        try {
            const metadata = await getFileMetadata(`avatars/${user.user_id}`);
            user.avatar = metadata ? `https://uploads.share.surf/avatars/${user.user_id}` : "/images/default.jpg";
        } catch {
            user.avatar = null;
        }

        if (!user.stripe_customer_id?.length) {
            user.stripe_customer_id = await createCustomer(user.email_address, user.name, user.user_id);
        }

        const subscriptions = await getSubscriptions(user.stripe_customer_id, { status: "active" });
        const subscription = subscriptions.length ? subscriptions[0] : null;

        const ip = (request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-host") ?? request.headers.get("x-forwarded-host")) ?? "";
        const country = await geolocateIP(ip);
        
        const credentials = await encodeJWT({
            ...user,
            subscriptionStartDate: subscription ? new Date(subscription.created * 1000) : null,
            country,
            timestamp: new Date().getTime()
        });
        
        const response = NextResponse.json({ success: true, destination: "/" }, { status: 200 });

        response.cookies.set("token", credentials, {
            httpOnly: true,
            secure: true,
            maxAge: 2592000
        });
    
        return response;
    } catch (ex: any) {
        return NextResponse.json({ success: false, error: ex.message }, { status: 500 });
    }
}

export async function DELETE(): Promise<NextResponse> {
    const response = NextResponse.json({ success: true }, { status: 200 });
    response.cookies.delete("token");

    return response;
}