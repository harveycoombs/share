import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { decodeJWT } from "@/lib/jwt";
import { verifyCaptcha } from "@/lib/captcha";
import sendEmail from "@/lib/email";
import { escapeHTML, determineIP } from "@/lib/utils";

export async function POST(request: Request): Promise<NextResponse> {
    const data:any = await request.json();

    const description = data.description ?? "";
    const name = data.name ?? "";
    const emailAddress = data.email ?? "";
    const captchaToken = data.captchaToken ?? "";

    if (!description.length || !name.length || !emailAddress.length || !captchaToken.length) return NextResponse.json({ error: "One or more fields were not provided." }, { status: 400 });

    const validCaptcha = await verifyCaptcha(captchaToken);
    if (!validCaptcha) return NextResponse.json({ error: "Invalid captcha." }, { status: 401 });

    const ip = determineIP(request.headers) ?? "Unknown";
    const userAgent = request.headers.get("user-agent") ?? "Unknown";

    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");
    
    try {
        const sent = await sendEmail({
            to: process.env.ADMIN_EMAIL ?? "",
            subject: "Share.surf - Issue",
            title: "Issue Report",
            html: `<p>${escapeHTML(description)}</p><br/><br/><p>Reporter Name: <strong>${escapeHTML(name)}</strong></p><p>Reporter Email Address: <strong>${escapeHTML(emailAddress)}</strong></p><p>User ID: <strong>${user?.user_id ?? "Guest"}</strong></p><p>IP Address: <strong>${escapeHTML(ip)}</strong></p><p>User Agent: <strong>${escapeHTML(userAgent)}</strong></p>`
        });

        return NextResponse.json({ success: true }, { status: 200 });
    } catch (ex: any) {
        console.error(ex);
        return NextResponse.json({ error: "Failed to send email." }, { status: 500 });
    }
}