import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { decodeJWT } from "@/lib/jwt";
import { getNotificationPreferences, insertNotificationPreferences, updateNotificationPreferences } from "@/lib/notifications";

export async function GET() {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const preferences = await getNotificationPreferences(user.user_id);
    return NextResponse.json({ preferences }, { status: 200 });
}

export async function PATCH(request: Request) {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    try {
        let updated = false;

        const { emailAddressChanges, passwordChanges, MFAChanges }: any = await request.json();

        const existingPreferences = await getNotificationPreferences(user.user_id);

        if (existingPreferences) {
            updated = await updateNotificationPreferences(user.user_id, {
                email_address_changes: emailAddressChanges,
                password_changes: passwordChanges,
                mfa_changes: MFAChanges
            });
        } else {
            updated = await insertNotificationPreferences(user.user_id, {
                email_address_changes: emailAddressChanges,
                password_changes: passwordChanges,
                mfa_changes: MFAChanges
            });
        }

        return NextResponse.json({ success: updated }, { status: 200 });
    } catch (ex: any) {
        return NextResponse.json({ error: ex.message }, { status: 500 });
    }
}