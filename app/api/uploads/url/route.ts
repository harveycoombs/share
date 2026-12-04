import { NextResponse } from "next/server";

import { getSignedURL } from "@/lib/storage";

export async function GET(request: Request): Promise<NextResponse> {
    const { searchParams } = new URL(request.url);

    const uploadid = searchParams.get("uploadid") ?? "";
    const filename = searchParams.get("filename") ?? "";

    if (!uploadid.length) return NextResponse.json({ error: "Invalid upload ID." }, { status: 400 });
    if (!filename.length) return NextResponse.json({ error: "Invalid filename." }, { status: 400 });

    const url = await getSignedURL(`uploads/${uploadid}/${filename}`);
    return NextResponse.json({ url }, { status: 200 });
}