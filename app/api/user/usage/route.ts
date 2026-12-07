import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { authenticate } from "@/lib/jwt";
import { getTotalUploadsThisMonth } from "@/lib/uploads";

export async function GET(_: Request) {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await authenticate(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    try {
        const { total, size } = await getTotalUploadsThisMonth(user.user_id);
        return NextResponse.json({ total, size }, { status: 200 });
    } catch (ex: any) {
        return NextResponse.json({ error: ex.message }, { status: 500 });
    }
}