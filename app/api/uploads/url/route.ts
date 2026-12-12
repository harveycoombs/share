import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { decodeJWT } from "@/lib/jwt";
import { getSignedURL } from "@/lib/storage";

export async function GET(request: Request): Promise<NextResponse> {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");

    const maxSize = user?.subscriptionStartDate?.length ? 10844792422 : user ? 1181116006 : 105906176;

    const { searchParams } = new URL(request.url);

    const uploadid = searchParams.get("uploadid") ?? "";
    const filename = searchParams.get("filename") ?? "";
    const size = parseInt(searchParams.get("size") || "0");

    if (!uploadid.length) return NextResponse.json({ error: "Invalid upload ID." }, { status: 400 });
    if (!filename.length) return NextResponse.json({ error: "Invalid filename." }, { status: 400 });
    if (!size || size > maxSize) return NextResponse.json({ error: "Invalid size." }, { status: 400 });

    const url = await getSignedURL(`uploads/${uploadid}/${filename}`, size);
    return NextResponse.json({ url, maxSize, size }, { status: 200 });
}