import { NextResponse } from "next/server";
import { Resend } from "resend";

import { verifyCaptcha } from "@/lib/captcha";
import sendEmail from "@/lib/email";
import { escapeHTML } from "@/lib/utils";

export async function POST(request: Request): Promise<NextResponse> {
    const data:any = await request.json();

    const description = data.description ?? "";
    const name = data.name ?? "";
    const organisation = data.organisation ?? "";
    const emailAddress = data.email ?? "";
    const captchaToken = data.captchaToken ?? "";

    if (!description.length || !name.length || !organisation.length || !emailAddress.length || !captchaToken.length) return NextResponse.json({ error: "One or more fields were not provided." }, { status: 400 });

    const validCaptcha = await verifyCaptcha(captchaToken);
    if (!validCaptcha) return NextResponse.json({ error: "Invalid captcha." }, { status: 401 });
    
    try {
        const sent = await sendEmail({
            to: process.env.ADMIN_EMAIL ?? "",
            subject: "Share.surf - DMCA Takedown Request",
            title: "DMCA Takedown Request",
            html: `<p>${escapeHTML(description)}</p><br/><br/><p>Name: <strong>${escapeHTML(name)}</strong></p><p>Email Address: <strong>${escapeHTML(emailAddress)}</strong></p><p>Organisation: <strong>${escapeHTML(organisation)}</strong></p>`
        });

        return NextResponse.json({ success: true }, { status: 200 });
    } catch (ex: any) {
        console.error(ex);
        return NextResponse.json({ error: "Failed to send email." }, { status: 500 });
    }
}