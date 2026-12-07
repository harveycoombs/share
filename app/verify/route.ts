import { NextResponse } from "next/server";

import { verifyUserAuthCode, updateUserAuthCode, updateUserStatus, UserStatus } from "@/lib/users";

export async function GET(request: Request): Promise<NextResponse> {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get("email") ?? "";
    const code = searchParams.get("code") ?? "";
    
    const verified = await verifyUserAuthCode(email, parseInt(code));

    if (!verified) return NextResponse.json({ error: "Invalid code." }, { status: 400 });

    await updateUserStatus(email, UserStatus.Verified);
    await updateUserAuthCode(email, null);
    
    return NextResponse.redirect("https://share.surf/");
}