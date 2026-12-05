import { authenticate } from "@/lib/jwt";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { updateUserPassword, verifyCredentials, checkUserPasswordUsage } from "@/lib/users";

export async function PATCH(request: Request) {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await authenticate(token ?? "");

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

    return NextResponse.json({ success: updated }, { status: 200 });
}