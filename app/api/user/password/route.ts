import { decodeJWT } from "@/lib/jwt";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { getUserDetails, updateUserPassword, verifyCredentials, checkUserPasswordUsage } from "@/lib/users";
import { getNotificationPreferences } from "@/lib/notifications";
import sendEmail, { getTemplate } from "@/lib/email";
import { escapeHTML } from "@/lib/utils";

export async function PATCH(request: Request) {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const details = await getUserDetails(user.user_id);
    if (!details) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const { oldPassword, newPassword }: any = await request.json();
    
    let updated = false;

    if (newPassword.length) {
        if (newPassword.length < 8) return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });

        const hasPassword = await checkUserPasswordUsage(details.email_address);

        if (hasPassword && !(await verifyCredentials(details.email_address, oldPassword))) {
            return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
        }

        updated = await updateUserPassword(user.user_id, newPassword);
    }

    if (updated) {
        const preferences = await getNotificationPreferences(user.user_id);

        if (preferences?.password_changes) {
            await sendEmail({
                to: details.email_address,
                subject: "Share.surf - Verification",
                title: "Password Changed",
                html: await getTemplate("account-change", { name: escapeHTML(details.name), field: "password" })
            });            
        }
    }

    return NextResponse.json({ success: updated }, { status: 200 });
}