import { decodeJWT } from "@/lib/jwt";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { getUserDetails, updateUserAuthCode } from "@/lib/users";
import sendEmail, { getTemplate } from "@/lib/email";
import { escapeHTML } from "@/lib/utils";

export async function PATCH(request: Request) {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const details = await getUserDetails(user.user_id);
    if (!details) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const code = crypto.randomUUID();
    const updated = await updateUserAuthCode(details.email_address, code);

    try {
        if (updated) {
            const baseUrl = new URL(request.url).origin;

            const sent = await sendEmail({
                to: details.email_address,
                subject: "Share.surf - Verification",
                title: "Verify Your Email Address",
                html: await getTemplate("verify-email", { name: escapeHTML(details.name), link: `${baseUrl}/verify?email=${encodeURIComponent(details.email_address)}&code=${code}` })
            });
        }

        return NextResponse.json({ success: updated }, { status: 200 });
    } catch (ex: any) {
        return NextResponse.json({ error: ex.message }, { status: 500 });
    }
}