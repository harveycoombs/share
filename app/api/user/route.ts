import { decodeJWT } from "@/lib/jwt";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { createUser, updateUserStatus, emailExists, getUserDetails, updateUser, checkUserPasswordUsage, UserStatus, updateUserAuthCode } from "@/lib/users";
import { normalizeEmail, checkEmailFormatIsValid, checkEmailDomainIsProhibited, escapeHTML } from "@/lib/utils";
import { insertNotificationPreferences, getNotificationPreferences } from "@/lib/notifications";
import { deleteUpload, getUploadHistory } from "@/lib/uploads";
import { deleteFolder } from "@/lib/storage";
import sendEmail, { getTemplate } from "@/lib/email";
import { verifyCaptcha } from "@/lib/captcha";
import { generateHash } from "@/lib/passwords";
import { deleteCustomer } from "@/lib/stripe/customers";

export async function GET(): Promise<NextResponse> {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const details = await getUserDetails(user.user_id);
    if (!details) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const { totp_secret, ...rest } = details;
    const has_password = await checkUserPasswordUsage(details.email_address);

    return NextResponse.json({ ...rest, has_totp: !!totp_secret?.length, has_password, avatar: user.avatar });
}

export async function POST(request: Request): Promise<NextResponse> {
    const data:any = await request.json();
    
    const name = (data.name ?? "").trim();
    const email = normalizeEmail(data.email);
    const password = data.password ?? "";
    const captchaToken = data.captchaToken ?? "";

    if (!name.length || !email.length || !password.length || !captchaToken.length) return NextResponse.json({ error: "One or more fields were not provided." }, { status: 400 });

    if (!checkEmailFormatIsValid(email)) return NextResponse.json({ error: "Invalid email address." }, { status: 400 });
    if (checkEmailDomainIsProhibited(email)) return NextResponse.json({ error: "This email address cannot be used." }, { status: 400 });

    if (typeof password !== "string" || password.length < 8) return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });

    const validCaptcha = await verifyCaptcha(captchaToken);
    if (!validCaptcha) return NextResponse.json({ error: "Invalid captcha." }, { status: 401 });

    const exists = await emailExists(email);
    if (exists) return NextResponse.json({ error: "Email address already in use." }, { status: 409 });

    const { success, userid, code } = await createUser(name, email, await generateHash(password));

    if (success) {
        await insertNotificationPreferences(userid, {
            email_address_changes: true,
            password_changes: true,
            mfa_changes: true
        });

        const baseUrl = new URL(request.url).origin;

        try {
            await sendEmail({
                to: email,
                subject: "Share.surf - Verification",
                title: "Verify Your Email Address",
                html: await getTemplate("verify-email", { name: escapeHTML(name), link: `${baseUrl}/verify?email=${encodeURIComponent(email)}&code=${code}` })
            });
        } catch (ex: any) {
            return NextResponse.json({ error: ex.message }, { status: 500 });
        }
    }

    return NextResponse.json({ success });
}

export async function PATCH(request: Request): Promise<NextResponse> {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const data:any = await request.json();
    
    const current = await getUserDetails(user.user_id);
    if (!current) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const name = (data.name ?? "").trim() || current.name;
    const email = normalizeEmail(data.emailAddress) || current.email_address;

    if (!name?.length || !email?.length) return NextResponse.json({ error: "One or more fields were not provided." }, { status: 400 });

    if (!checkEmailFormatIsValid(email)) return NextResponse.json({ error: "Invalid email address." }, { status: 400 });
    if (checkEmailDomainIsProhibited(email)) return NextResponse.json({ error: "This email address cannot be used." }, { status: 400 });

    const exists = await emailExists(email, user.user_id);
    if (exists) return NextResponse.json({ error: "Email address already in use." }, { status: 409 });

    const updated = await updateUser(user.user_id, name, email);

    if (updated && user.email_address != email) {
        await updateUserStatus(user.user_id, UserStatus.Unverified);

        try {
            const code = crypto.randomUUID();
            const updated = await updateUserAuthCode(email, code);

            if (updated) {
                const preferences = await getNotificationPreferences(user.user_id);

                if (preferences?.email_address_changes) {
                    const baseUrl = new URL(request.url).origin;

                    await sendEmail({
                        to: email,
                        subject: "Share.surf - Verification",
                        title: "Verify Your Email Address",
                        html: await getTemplate("verify-email", { name: escapeHTML(name), link: `${baseUrl}/verify?email=${encodeURIComponent(email)}&code=${code}` })
                    });
                }
            }
        } catch (ex: any) {
            console.error(ex);
        }
    }

    return NextResponse.json({ updated }, { status: 200 });
}

export async function DELETE(): Promise<NextResponse> {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const deleted = await updateUserStatus(user.user_id, UserStatus.Deleted);

    const response = NextResponse.json({ deleted }, { status: 200 });

    if (deleted) {
        const uploads = await getUploadHistory(user.user_id);

        for (const upload of uploads) {
            await deleteFolder(`uploads/${upload.access_id}/`).catch((ex: any) => console.error(ex.message));
            await deleteUpload(user.user_id, upload.upload_id ?? "");
        }

        await deleteCustomer(user.stripe_customer_id);

        response.cookies.delete("token");

        await sendEmail({
            to: user.email_address,
            subject: "Share.surf - Account Deletion",
            title: "Account Deleted",
            html: await getTemplate("account-deleted", { name: escapeHTML(user.name) })
        });     
    }

    return response;
}