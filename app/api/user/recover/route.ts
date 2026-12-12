import { NextResponse } from "next/server";

import { updateUserAuthCode, getUserByEmailAddress } from "@/lib/users";
import { verifyCaptcha } from "@/lib/captcha";
import sendEmail, { getTemplate } from "@/lib/email";
import { escapeHTML } from "@/lib/utils";

export async function PATCH(request: Request): Promise<NextResponse> {
    const data:any = await request.json();

    const email = data.email ?? "";
    const captchaToken = data.captchaToken ?? "";

    if (!email.length || !captchaToken.length) return NextResponse.json({ error: "One or more fields were not provided." }, { status: 400 });

    const validCaptcha = await verifyCaptcha(captchaToken);
    if (!validCaptcha) return NextResponse.json({ error: "Invalid captcha." }, { status: 401 });

    try {
        const code = crypto.randomUUID();
        const updated = await updateUserAuthCode(email, code);

        if (!updated) return NextResponse.json({ error: "Failed to generate authentication code." }, { status: 500 });

        const user = await getUserByEmailAddress(email);

        const sent = await sendEmail({
            to: email,
            subject: "Share.surf - Reset Password",
            title: "Reset Your Password",
            html: await getTemplate("forgot-password", { name: escapeHTML(user?.name ?? ""), code })
        });

        return NextResponse.json({ success: true });
    } catch (ex: any) {
        console.error(ex);
        return NextResponse.json({ error: "Failed to send email." }, { status: 500 });
    }
}