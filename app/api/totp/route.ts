import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { authenticator } from "otplib";
import qrcode from "qrcode";

import { decodeJWT } from "@/lib/jwt";
import { getUserByEmailAddress, updateUserTOTPSettings, getUserTOTPSecret, updateUserStripeCustomerID } from "@/lib/users";
import { encodeJWT } from "@/lib/jwt";
import { getFileMetadata } from "@/lib/storage";
import { getSubscriptions } from "@/lib/stripe/subscriptions";
import { createCustomer } from "@/lib/stripe/customers";
import { geolocateIP, determineIP } from "@/lib/utils";
import { getNotificationPreferences } from "@/lib/notifications";
import sendEmail from "@/lib/email";

export async function GET(request: Request): Promise<NextResponse> {
    const token = new URL(request.url).searchParams.get("token") ?? "";

    const cookieJar = await cookies();
    const emailCookie = cookieJar.get("email")?.value;

    if (!emailCookie?.length) return NextResponse.json({ error: "Missing email address." }, { status: 400 });

    const decoded = await decodeJWT(emailCookie);
    if (!decoded) return NextResponse.json({ error: "Invalid authentication. Please try signing in again." }, { status: 401 });

    const secret = await getUserTOTPSecret(decoded.email ?? "");

    const valid = authenticator.verify({ token, secret });
    if (!valid) return NextResponse.json({ error: "Invalid token." }, { status: 400 });

    const response = NextResponse.json({ success: true }, { status: 200 });

    cookieJar.delete("email");

    const user = await getUserByEmailAddress(decoded.email ?? "");

    try {
        const metadata = await getFileMetadata(`avatars/${user.user_id}`);
        user.avatar = metadata ? `https://uploads.share.surf/avatars/${user.user_id}` : "/images/default.jpg";
    } catch {
        user.avatar = null;
    }

    if (!user.stripe_customer_id?.length) {
        user.stripe_customer_id = await createCustomer(user.email_address, user.name, user.user_id);
        await updateUserStripeCustomerID(user.user_id, user.stripe_customer_id);
    }

    const subscriptions = await getSubscriptions(user.stripe_customer_id, { status: "active" });
    const subscription = subscriptions.length ? subscriptions[0] : null;

    const ip = determineIP(request.headers);
    const country = request.headers.get("cf-ipcountry") || await geolocateIP(ip)
    
    delete user.totp_secret;

    const credentials = await encodeJWT({
        ...user,
        subscriptionStartDate: subscription ? new Date(subscription.created * 1000) : null,
        country,
        timestamp: Date.now()
    });

    response.cookies.set("token", credentials, {
        httpOnly: true,
        secure: true,
        maxAge: 2629746
    });

    return response;
}

export async function POST(): Promise<NextResponse> {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const secret = authenticator.generateSecret();
    const otpauth = authenticator.keyuri(user.email_address, "Share.surf", secret);
    const qr = await qrcode.toDataURL(otpauth);

    const updated = await updateUserTOTPSettings(user.user_id, secret);

    if (updated) {
        const preferences = await getNotificationPreferences(user.user_id);

        if (preferences?.mfa_changes) {
            await sendEmail({
                to: user.email_address,
                subject: "Share.surf - 2FA Enabled",
                title: "2FA Enabled",
                html: "TOTP 2-factor authentication has been enabled on your account. If you did not request this, please <a href='mailto:contact@harveycoombs.com'>click here</a> to receive support."
            });
        }
    }

    return NextResponse.json({ qr, secret });
}

export async function DELETE(): Promise<NextResponse> {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const disabled = await updateUserTOTPSettings(user.user_id, "");

    if (disabled) {
        const preferences = await getNotificationPreferences(user.user_id);

        if (preferences?.mfa_changes) {
            await sendEmail({
                to: user.email_address,
                subject: "Share.surf - 2FA Disabled",
                title: "2FA Disabled",
                html: "TOTP 2-factor authentication has been disabled on your account. If you did not request this, please <a href='mailto:contact@harveycoombs.com'>click here</a> to receive support."
            });
        }
    }

    return NextResponse.json({ disabled });
}