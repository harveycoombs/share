import { decodeJWT } from "@/lib/jwt";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { updateUserPassword, verifyCredentials, checkUserPasswordUsage } from "@/lib/users";
import { getNotificationPreferences } from "@/lib/notifications";
import sendEmail from "@/lib/email";
import { escapeHTML } from "@/lib/utils";

export async function PATCH(request: Request) {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const { oldPassword, newPassword }: any = await request.json();
    
    let updated = false;

    if (newPassword.length) {
        if (newPassword.length < 8) return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });

        const hasPassword = await checkUserPasswordUsage(user.email_address);

        if (hasPassword && !(await verifyCredentials(user.email_address, oldPassword))) {
            return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
        }

        updated = await updateUserPassword(user.user_id, newPassword);
    }

    if (updated) {
        const preferences = await getNotificationPreferences(user.user_id);

        if (preferences?.password_changes) {
            await sendEmail({
                to: user.email_address,
                subject: "Share.surf - Verification",
                html: `<p>Hello ${escapeHTML(user.name)},</p> <p>The password for your <i>Share.surf</i> account has been changed. If you did not make this change, contact support by <a href="mailto:contact@harveycoombs.com" style="font-weight: bold;">clicking here</a>.</p>`
            });            
        }
    }

    return NextResponse.json({ success: updated }, { status: 200 });
}