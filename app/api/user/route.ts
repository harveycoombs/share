import { authenticate } from "@/lib/jwt";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { createUser, updateUserStatus, emailExists, getUserDetails, updateUser, checkUserPasswordUsage, UserStatus, updateUserAuthCode } from "@/lib/users";
import { generateCode, normalizeEmail, checkEmailFormatIsValid, checkEmailDomainIsProhibited } from "@/lib/utils";
import { deleteUpload, getUploadHistory } from "@/lib/uploads";
import { deleteFolder } from "@/lib/storage";
import sendEmail from "@/lib/email";

export async function GET(_: Request): Promise<NextResponse> {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await authenticate(token ?? "");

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
    const captchaToken = data.captchaToken ?? "";

    if (!name.length || !email.length || !captchaToken.length) return NextResponse.json({ error: "One or more fields were not provided." }, { status: 400 });

    if (!checkEmailFormatIsValid(email)) return NextResponse.json({ error: "Invalid email address." }, { status: 400 });
    if (checkEmailDomainIsProhibited(email)) return NextResponse.json({ error: "This email address cannot be used." }, { status: 400 });

    const captchaResponse = await fetch("https://hcaptcha.com/siteverify", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ response: captchaToken, secret: process.env.HCAPTCHA_SECRET_KEY! }).toString(),
    });

    const captchaResult: any = captchaResponse.ok ? await captchaResponse.json() : null;
    if (!captchaResult?.success) return NextResponse.json({ error: "Invalid captcha." }, { status: 401 });

    const exists = await emailExists(email);
    if (exists) return NextResponse.json({ error: "Email address already in use." }, { status: 409 });

    const { success, duplicate, code } = await createUser(name, email);
    if (duplicate) return NextResponse.json({ error: "Email address already in use." }, { status: 409 });

    if (success) {
        const baseUrl = new URL(request.url).origin;

        try {
            await sendEmail({
                to: email,
                subject: "Share.surf - Verification",
                html: `<p>Hello ${name},</p> <p>Thank you for signing up to <i>Share.surf</i>. Log into your new account by <a href="${baseUrl}/signin/confirm?email=${encodeURIComponent(email)}&code=${code}" style="font-weight: bold;">clicking here</a>.</p>`
            });
        } catch (ex: any) {
            console.error(ex);
        }
    }

    return NextResponse.json({ success });
}

export async function PATCH(request: Request): Promise<NextResponse> {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await authenticate(token ?? "");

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
            const code = generateCode();
            const updated = await updateUserAuthCode(email, code);

            if (updated) {
                const baseUrl = new URL(request.url).origin;

                await sendEmail({
                    to: email,
                    subject: "Share.surf - Verification",
                    html: `<p>Hello ${user.name},</p> <p>Your email address used for your <i>Share.surf</i> account has been changed. Verify your email address by <a href="${baseUrl}/verify?email=${encodeURIComponent(email)}&code=${code}" style="font-weight: bold;">clicking here</a>.</p>`
                });
            }
        } catch (ex: any) {
            console.error(ex);
        }
    }

    return NextResponse.json({ updated }, { status: 200 });
}

export async function DELETE(_: Request): Promise<NextResponse> {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await authenticate(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const deleted = await updateUserStatus(user.user_id, UserStatus.Deleted);

    if (deleted) {
        const uploads = await getUploadHistory(user.user_id);

        for (const upload of uploads) {
            await deleteFolder(`uploads/${upload.access_id}/`).catch((ex: any) => console.error(ex.message));
            await deleteUpload(user.user_id, upload.upload_id);
        }
    }

    return NextResponse.json({ deleted });
}