import { NextResponse } from "next/server";

import { verifyUserAuthCode, updateUserAuthCode, updateUserStatus, UserStatus } from "@/lib/users";

export async function POST(request: Request): Promise<NextResponse> {
    const { email, code }: any = await request.json();
    const verified = await verifyUserAuthCode(email, parseInt(code));

    if (!verified) return NextResponse.json({ error: "Invalid code." }, { status: 400 });

    await updateUserStatus(email, UserStatus.Verified);
    await updateUserAuthCode(email, null);
    
    return NextResponse.redirect("https://share.surf/");
}