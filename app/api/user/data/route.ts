import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import AdmZip from "adm-zip";

import { decodeJWT } from "@/lib/jwt";
import { getUserDetails } from "@/lib/users";
import { getUploadHistory } from "@/lib/uploads";
import sendEmail, { getTemplate } from "@/lib/email";
import { escapeHTML } from "@/lib/utils";

export async function GET(): Promise<NextResponse> {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");

    if (!user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

    const zip = new AdmZip();

    const details = await getUserDetails(user.user_id);
    const uploads = await getUploadHistory(user.user_id);

	delete details.password;
	delete details.totp_secret;
	
    const detailsBuff = Buffer.from(JSON.stringify(details, null, 2));
    const uploadsBuff = Buffer.from(JSON.stringify(uploads, null, 2));

    zip.addFile("details.json", detailsBuff);
    zip.addFile("uploads.json", uploadsBuff);

    const buffer = await zip.toBufferPromise();

    const sent = await sendEmail({
        to: details?.email_address ?? "",
        subject: "Share - GDPR Data Export",
        title: "Your Data Export",
        html: await getTemplate("data-export", { name: escapeHTML(details?.name ?? "") }),
        attachments: [{
            filename: "data.zip",
            content: Buffer.from(buffer)
        }]
    });

    return NextResponse.json({ success: sent }, { status: 200 });
}