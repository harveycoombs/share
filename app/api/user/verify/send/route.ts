import { authenticate } from "@/lib/jwt";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { generateCode } from "@/lib/utils";
import { updateUserAuthCode } from "@/lib/users";
import sendEmail from "@/lib/email";

export async function PATCH(request: Request) {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await authenticate(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const code = generateCode();
    const updated = await updateUserAuthCode(user.email_address, code);

    try {
        if (updated) {
            const baseUrl = new URL(request.url).origin;

            await sendEmail({
                to: user.email_address,
                subject: "Share.surf - Verification",
                html: `<p>Hello ${user.name},</p> <p>Thank you for signing up to <i>Share.surf</i>. Verify your email address by <a href="${baseUrl}/verify?email=${encodeURIComponent(user.email_address)}&code=${code}" style="font-weight: bold;">clicking here</a>.</p>`
            });
        }

        return NextResponse.json({ success: updated }, { status: 200 });
    } catch (ex: any) {
        return NextResponse.json({ error: ex.message }, { status: 500 });
    }
}