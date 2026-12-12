import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { decodeJWT } from "@/lib/jwt";
import { getTotalUploadsThisMonth } from "@/lib/uploads";
import { determineIP } from "@/lib/utils";

export async function GET(request: Request) {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    try {
        const ip = determineIP(request.headers);
        const { total, size } = await getTotalUploadsThisMonth(user.user_id, ip);

        return NextResponse.json({ total, size }, { status: 200 });
    } catch (ex: any) {
        return NextResponse.json({ error: ex.message }, { status: 500 });
    }
}