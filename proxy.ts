import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { getUploadDetails, incrementUploadViews, deleteUploadFromAccessID } from "@/lib/uploads";
import { decodeJWT, encodeJWT } from "@/lib/jwt";
import { getUserUpdatedDate, getSessionUser } from "@/lib/users";
import { getSubscriptions } from "@/lib/stripe/subscriptions";
import { getFileMetadata, deleteFolder } from "@/lib/storage";
import { verify } from "@/lib/passwords";

const RESERVED_PATHS = ["/api", "/signin", "/signup", "/protected", "/recover", "/mfa", "/plus", "/checkout", "/verify"];

const TOKEN_COOKIE_OPTIONS = {
	httpOnly: true,
	secure: true,
	sameSite: "lax",
	path: "/",
	maxAge: 2592000
} as const;

type TokenRefresh = | { action: "keep" } | { action: "set", token: string } | { action: "clear" };

async function refreshToken(request: NextRequest): Promise<TokenRefresh> {
	const token = request.cookies.get("token")?.value;
	if (!token) return { action: "keep" };

	const user = await decodeJWT(token);
	if (!user) return { action: "clear" };

	const updatedDate = await getUserUpdatedDate(user.user_id);
	if (!updatedDate || updatedDate <= user.timestamp) return { action: "keep" };

	const fresh = await getSessionUser(user.user_id);
	if (!fresh) return { action: "clear" };

	const [subscription] = await getSubscriptions(fresh.stripe_customer_id, { status: "active" });

    let avatar;

    try {
        const metadata = await getFileMetadata(`avatars/${user.user_id}`);
        avatar = metadata ? `https://uploads.share.surf/avatars/${user.user_id}` : "/images/default.jpg";
    } catch {
        avatar = null;
    }

	const refreshed = await encodeJWT({
		...fresh,
        avatar,
		country: user.country,
		subscriptionStartDate: subscription ? new Date(subscription.created * 1000) : null,
		timestamp: Date.now()
	});

	return { action: "set", token: refreshed };
}

async function nextWithFreshToken(request: NextRequest) {
	const result = await refreshToken(request);
	if (result.action === "keep") return NextResponse.next();

	if (result.action === "set") request.cookies.set("token", result.token);
	else request.cookies.delete("token");

	const response = NextResponse.next({ request: { headers: request.headers } });

	if (result.action === "set") response.cookies.set("token", result.token, TOKEN_COOKIE_OPTIONS);
	else response.cookies.delete("token");

	return response;
}

export async function proxy(request: NextRequest) {
	const { pathname } = request.nextUrl;

	const isAppRoute = pathname === "/" || RESERVED_PATHS.some(rp => pathname === rp || pathname.startsWith(rp + "/"));

	if (isAppRoute) {
		if (pathname.startsWith("/api/")) return NextResponse.next();
		return nextWithFreshToken(request);
	}

	if (/[.\-?&]/.test(pathname)) return NextResponse.next();

	const id = pathname.slice(1);
	const password = request.headers.get("Share-Upload-Password");

	const upload = await getUploadDetails(id);
	if (!upload) return NextResponse.next();

	if (upload.expires_at && upload.expires_at < Date.now()) {
		await deleteFolder(`uploads/${id}/`);
		await deleteUploadFromAccessID(id);

		return NextResponse.next();
	}

	if (!password && upload.password?.length) return NextResponse.redirect(`https://share.surf/protected/${id}`);

	const valid = !upload.password?.length || await verify(password ?? "", upload.password);
	if (!valid) return NextResponse.json({ error: "Invalid password." }, { status: 401 });

    await incrementUploadViews(id);

	return NextResponse.redirect(`https://uploads.share.surf/uploads/${id}/${encodeURIComponent(upload.title ?? "")}`);
}

export const config = {
    matcher: ["/((?!_next/static|_next/image|images/|documents/|favicon.ico).*)"]
};