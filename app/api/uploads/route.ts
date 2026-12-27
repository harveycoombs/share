import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { insertUploadHistory, getUploadHistory, renameUpload, deleteUpload, deleteUploadFromAccessID, getUserUpload, getTotalUploadsThisMonth } from "@/lib/uploads";
import { decodeJWT, encodeUploadToken, decodeUploadToken } from "@/lib/jwt";
import { deleteFolder, moveFile } from "@/lib/storage";
import { verifyCaptcha } from "@/lib/captcha";
import { determineIP } from "@/lib/utils";
import { INDIVIDUAL_PLUS_LIMIT, INDIVIDUAL_FREE_LIMIT, INDIVIDUAL_GUEST_LIMIT, MONTHLY_PLUS_LIMIT, MONTHLY_FREE_LIMIT, MONTHLY_GUEST_LIMIT, EXPIRATION_PLUS_LIMIT, EXPIRATION_FREE_LIMIT, UPLOADS_PAGE_SIZE } from "@/lib/constants";

export const maxRequestBodySize = "4gb";

export async function GET(request: Request): Promise<NextResponse> {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search") ?? "";
    const page = Math.max(parseInt(searchParams.get("page") || "0") || 0, 0);

    const uploads = await getUploadHistory(user.user_id, search, page);

    return NextResponse.json({ uploads, more: uploads.length === UPLOADS_PAGE_SIZE }, { status: 200 });
}

export async function POST(request: Request): Promise<NextResponse> {
    const data: any = await request.json();

    const total = data.total ?? 0;
    const individualSize = data.size ?? 0;

    if (!total) return NextResponse.json({ error: "No files were uploaded." }, { status: 400 });

    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");

    const maxIndividualSize = user?.subscriptionStartDate?.length ? INDIVIDUAL_PLUS_LIMIT : user ? INDIVIDUAL_FREE_LIMIT : INDIVIDUAL_GUEST_LIMIT;
    const maxMonthlySize = user?.subscriptionStartDate?.length ? MONTHLY_PLUS_LIMIT : user ? MONTHLY_FREE_LIMIT : MONTHLY_GUEST_LIMIT;

    if (individualSize > maxIndividualSize) return NextResponse.json({ error: "Uploaded files are too large." }, { status: 413 });

    const { size } = await getTotalUploadsThisMonth(user?.user_id ?? null, determineIP(request.headers));
    if (size + individualSize > maxMonthlySize) return NextResponse.json({ error: "You have reached your monthly upload size limit. Upgrade to Plus for more." }, { status: 413 });

    const title = data.title ?? "";
    const contentType = data.contentType ?? "";
    const password = data.password ?? "";
    const captchaToken = data.captchaToken ?? "";
    const expiration = parseInt(data.expiration || "86400");
    const maxExpiration = user?.subscriptionStartDate?.length ? EXPIRATION_PLUS_LIMIT : EXPIRATION_FREE_LIMIT;

    if (!title.length) return NextResponse.json({ error: "Invalid upload name." }, { status: 400 });
    if (password.length && !user?.subscriptionStartDate?.length) return NextResponse.json({ error: "Upgrade to Plus to password protect your uploads." }, { status: 403 });
    if (!expiration || expiration < 1 || expiration > maxExpiration) return NextResponse.json({ error: `Uploads must expire within ${maxExpiration / 86400} day(s).` }, { status: 400 });

    if (!user) {
        const validCaptcha = await verifyCaptcha(captchaToken);
        if (!validCaptcha) return NextResponse.json({ error: "Invalid captcha." }, { status: 401 });
    }

    const ip = determineIP(request.headers);

    const accessid = await insertUploadHistory(user?.user_id ?? null, title, ip, total, individualSize, password, contentType, expiration);
    if (!accessid.length) return NextResponse.json({ error: "Unable to create upload." }, { status: 500 });

    const uploadToken = await encodeUploadToken(accessid, title, individualSize);
    return NextResponse.json({ accessid, token: uploadToken }, { status: 200 });
}

export async function PATCH(request: Request): Promise<NextResponse> {
    const data:any = await request.json();
    const id = data.uploadid || "";
    const title = (data.name ?? "").replace(/[\/\\]/g, "_").trim();

    if (!id.length) return NextResponse.json({ error: "Invalid upload ID." }, { status: 400 });
    if (!title) return NextResponse.json({ error: "Invalid upload name." }, { status: 400 });

    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const upload = await getUserUpload(user.user_id, id);
    if (!upload) return NextResponse.json({ error: "Upload not found." }, { status: 404 });

    try {
        await moveFile(`uploads/${upload.access_id}/${upload.title}`, `uploads/${upload.access_id}/${title}`);
    } catch (ex: any) {
        console.error(`Unable to rename file for ${id}: `, ex.message);
        return NextResponse.json({ success: false }, { status: 500 });
    }

    const success = await renameUpload(user.user_id, id, title);
    return NextResponse.json({ success }, { status: 200 });
}

export async function DELETE(request: Request): Promise<NextResponse> {
    const data:any = await request.json();

    if (data.token?.length) {
        const upload = await decodeUploadToken(data.token);
        if (!upload) return NextResponse.json({ error: "Invalid upload token." }, { status: 401 });

        try {
            await deleteFolder(`uploads/${upload.uploadid}/`);
        } catch (ex: any) {
            console.error(`Unable to delete files for ${upload.uploadid}: `, ex.message);
            return NextResponse.json({ success: false }, { status: 500 });
        }

        const success = await deleteUploadFromAccessID(upload.uploadid);
        return NextResponse.json({ success }, { status: 200 });
    }

    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const uploadids: string[] = data.uploadid ? [data.uploadid] : JSON.parse(data.uploads || "[]");

    if (!uploadids.length) return NextResponse.json({ error: "Invalid upload ID(s)." }, { status: 400 });

    let success = true;

    for (const uploadid of uploadids) {
        const upload = await getUserUpload(user.user_id, uploadid);

        if (!upload) {
            success = false;
            continue;
        }

        try {
            await deleteFolder(`uploads/${upload.access_id}/`);
            success = true;
        } catch (ex: any) {
            console.error(`Unable to delete files for ${uploadid}: `, ex.message);
            success = false;
        }

        success = (await deleteUpload(user.user_id, uploadid)) && success;
    }

    return NextResponse.json({ success }, { status: success ? 200 : 500 });
}