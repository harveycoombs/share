import { NextResponse } from "next/server";

import { decodeUploadToken } from "@/lib/jwt";
import { checkFileExists, createMultipartUpload, getSignedPartURL, completeMultipartUpload } from "@/lib/storage";
import { checkAccessIDExists } from "@/lib/uploads";
import { MULTIPART_PART_SIZE } from "@/lib/constants";

export async function POST(request: Request): Promise<NextResponse> {
    const data: any = await request.json();

    const upload = await decodeUploadToken(data.token ?? "");
    if (!upload) return NextResponse.json({ error: "Invalid upload token." }, { status: 401 });

    const exists = await checkAccessIDExists(upload.uploadid);
    if (!exists) return NextResponse.json({ error: "Upload not found." }, { status: 404 });

    const key = `uploads/${upload.uploadid}/${upload.title}`;

    const multipartid = data.multipartid ?? "";
    const part = parseInt(data.part || "0");

    try {
        if (!multipartid.length) {
            const uploaded = await checkFileExists(key);
            if (uploaded) return NextResponse.json({ error: "This file has already been uploaded." }, { status: 409 });

            const createdid = await createMultipartUpload(key);
            return NextResponse.json({ multipartid: createdid }, { status: 200 });
        }

        if (!part || part < 1 || part > Math.ceil(upload.size / MULTIPART_PART_SIZE)) return NextResponse.json({ error: "Invalid part number." }, { status: 400 });

        const url = await getSignedPartURL(key, multipartid, part);
        return NextResponse.json({ url }, { status: 200 });
    } catch (ex: any) {
        return NextResponse.json({ error: ex.message }, { status: 500 });
    }
}

export async function PATCH(request: Request): Promise<NextResponse> {
    const data: any = await request.json();

    const upload = await decodeUploadToken(data.token ?? "");
    if (!upload) return NextResponse.json({ error: "Invalid upload token." }, { status: 401 });

    const multipartid = data.multipartid ?? "";
    if (!multipartid.length) return NextResponse.json({ error: "Invalid multipart upload ID." }, { status: 400 });

    const exists = await checkAccessIDExists(upload.uploadid);
    if (!exists) return NextResponse.json({ error: "Upload not found." }, { status: 404 });

    try {
        const success = await completeMultipartUpload(`uploads/${upload.uploadid}/${upload.title}`, multipartid, upload.size);
        if (!success) return NextResponse.json({ error: "Uploaded file is incomplete." }, { status: 400 });

        return NextResponse.json({ success }, { status: 200 });
    } catch (ex: any) {
        return NextResponse.json({ error: ex.message }, { status: 500 });
    }
}
