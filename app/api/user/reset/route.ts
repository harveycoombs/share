import { NextResponse } from "next/server";
import { Resend } from "resend";

import { resetPassword } from "@/lib/users";

export async function PATCH(request: Request): Promise<NextResponse> {
    const data:any = await request.json();

    const email = data.email ?? "";
    const code = data.code ?? "";
    const password = data.password ?? "";
    const captchaToken = data.captchaToken ?? "";

    if (!email.length || !password.length || !captchaToken.length) return NextResponse.json({ error: "One or more fields were not provided." }, { status: 400 });

    if (!/^[0-9]{6}$/.test(code)) return NextResponse.json({ error: "Invalid reset code." }, { status: 400 });

    const captchaResponse = await fetch("https://hcaptcha.com/siteverify", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `response=${captchaToken}&secret=${process.env.HCAPTCHA_SECRET_KEY!}`,
    });

    if (!captchaResponse.ok) return NextResponse.json({ error: "Invalid captcha." }, { status: 401 });

    try {
        const updated = await resetPassword(email, parseInt(code), password);

        if (!updated) return NextResponse.json({ error: "Failed to reset password." }, { status: 500 });

        const resend = new Resend(process.env.RESEND_API_KEY!);

        const result = await resend.emails.send({
            from: "noreply@share.surf",
            to: email,
            subject: "Share.surf - Password Changed",
            html: `<p>Hello, your password has just been changed. If you did not make this change, <a href="mailto:contact@harveycoombs.com" style="font-weight:bold;">Contact Support</a>.</p>`
        });

        return NextResponse.json({ success: result.data ? true : false });
    } catch (ex: any) {
        console.error(ex);
        return NextResponse.json({ error: "Failed to send email." }, { status: 500 });
    }
}