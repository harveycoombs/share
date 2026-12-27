import { NextResponse } from "next/server";

import { resetPassword, getUserByEmailAddress } from "@/lib/users";
import { verifyCaptcha } from "@/lib/captcha";
import sendEmail, { getTemplate } from "@/lib/email";
import { escapeHTML } from "@/lib/utils";

export async function PATCH(request: Request): Promise<NextResponse> {
    const data:any = await request.json();

    const email = data.email ?? "";
    const code = data.code ?? "";
    const password = data.password ?? "";
    const captchaToken = data.captchaToken ?? "";

    if (!email.length || !password.length || !captchaToken.length) return NextResponse.json({ error: "One or more fields were not provided." }, { status: 400 });

    if (!code.length) return NextResponse.json({ error: "Invalid reset code." }, { status: 400 });

    const validCaptcha = await verifyCaptcha(captchaToken);
    if (!validCaptcha) return NextResponse.json({ error: "Invalid captcha." }, { status: 401 });

    if (password.length < 8) return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });

    try {
        const updated = await resetPassword(email, code, password);

        if (!updated) return NextResponse.json({ error: "Failed to reset password." }, { status: 500 });

        const user = await getUserByEmailAddress(email);

        const sent = await sendEmail({
            to: email,
            subject: "Share.surf - Password Changed",
            title: "Password Changed",
            html: await getTemplate("account-change", { name: escapeHTML(user?.name ?? ""), field: "password" })
        });

        return NextResponse.json({ success: true });
    } catch (ex: any) {
        console.error(ex);
        return NextResponse.json({ error: ex.message }, { status: 500 });
    }
}