import { NextResponse } from "next/server";

import { decodeUploadToken } from "@/lib/jwt";
import { checkFileExists, getSignedURL } from "@/lib/storage";
import { checkAccessIDExists } from "@/lib/uploads";

export async function POST(request: Request): Promise<NextResponse> {
    const data: any = await request.json();

    const upload = await decodeUploadToken(data.token ?? "");
    if (!upload) return NextResponse.json({ error: "Invalid upload token." }, { status: 401 });

    const exists = await checkAccessIDExists(upload.uploadid);
    if (!exists) return NextResponse.json({ error: "Upload not found." }, { status: 404 });

    const key = `uploads/${upload.uploadid}/${upload.title}`;

    const uploaded = await checkFileExists(key);
    if (uploaded) return NextResponse.json({ error: "This file has already been uploaded." }, { status: 409 });

    const url = await getSignedURL(key, upload.size);
    return NextResponse.json({ url }, { status: 200 });
}
