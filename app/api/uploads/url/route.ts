import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { decodeJWT } from "@/lib/jwt";
import { getSignedURL } from "@/lib/storage";
import { INDIVIDUAL_PLUS_LIMIT, INDIVIDUAL_FREE_LIMIT, INDIVIDUAL_GUEST_LIMIT, MONTHLY_PLUS_LIMIT, MONTHLY_FREE_LIMIT, MONTHLY_GUEST_LIMIT } from "@/lib/constants";
import { getTotalUploadsThisMonth } from "@/lib/uploads";
import { determineIP } from "@/lib/utils";

export async function GET(request: Request): Promise<NextResponse> {
    const cookieJar = await cookies();
    const token = cookieJar.get("token")?.value;
    const user = await decodeJWT(token ?? "");

    const maxIndividualSize = user?.subscriptionStartDate?.length ? INDIVIDUAL_PLUS_LIMIT : user ? INDIVIDUAL_FREE_LIMIT : INDIVIDUAL_GUEST_LIMIT;
    const maxMonthlySize = user?.subscriptionStartDate?.length ? MONTHLY_PLUS_LIMIT : user ? MONTHLY_FREE_LIMIT : MONTHLY_GUEST_LIMIT;

    const { searchParams } = new URL(request.url);

    const uploadid = searchParams.get("uploadid") ?? "";
    const filename = searchParams.get("filename") ?? "";
    const uploadSize = parseInt(searchParams.get("size") || "0");

    if (!uploadid.length) return NextResponse.json({ error: "Invalid upload ID." }, { status: 400 });
    if (!filename.length) return NextResponse.json({ error: "Invalid filename." }, { status: 400 });
    if (uploadSize > maxIndividualSize) return NextResponse.json({ error: "Invalid size." }, { status: 400 });

    const { size } = await getTotalUploadsThisMonth(user?.user_id ?? null, determineIP(request.headers));
    if (size > maxMonthlySize) return NextResponse.json({ error: "You have reached your monthly upload size limit. Upgrade to Plus for more." }, { status: 413 });

    const url = await getSignedURL(`uploads/${uploadid}/${filename}`, uploadSize);
    return NextResponse.json({ url }, { status: 200 });
}