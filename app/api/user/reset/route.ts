import { NextResponse } from "next/server";

import { resetPassword } from "@/lib/users";
import { verifyCaptcha } from "@/lib/captcha";
import sendEmail from "@/lib/email";

export async function PATCH(request: Request): Promise<NextResponse> {
    const data:any = await request.json();

    const email = data.email ?? "";
    const code = data.code ?? "";
    const password = data.password ?? "";
    const captchaToken = data.captchaToken ?? "";

    if (!email.length || !password.length || !captchaToken.length) return NextResponse.json({ error: "One or more fields were not provided." }, { status: 400 });

    if (!/^[0-9]{6}$/.test(code)) return NextResponse.json({ error: "Invalid reset code." }, { status: 400 });

    const validCaptcha = await verifyCaptcha(captchaToken);
    if (!validCaptcha) return NextResponse.json({ error: "Invalid captcha." }, { status: 401 });

    try {
        const updated = await resetPassword(email, code, password);

        if (!updated) return NextResponse.json({ error: "Failed to reset password." }, { status: 500 });

        const sent = await sendEmail({
            to: email,
            subject: "Share.surf - Password Changed",
            html: `<p>Hello, your password has just been changed. If you did not make this change, <a href="mailto:contact@harveycoombs.com" style="font-weight:bold;">Contact Support</a>.</p>`
        });

        return NextResponse.json({ success: true });
    } catch (ex: any) {
        console.error(ex);
        return NextResponse.json({ error: ex.message }, { status: 500 });
    }
}