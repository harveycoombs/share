import { NextRequest, NextResponse } from "next/server";

import { createUser, emailExists, getUserByEmailAddress, getUserDiscordIDFromEmail } from "@/lib/users";
import { encodeJWT } from "@/lib/jwt";
import { uploadFile } from "@/lib/storage";

export async function GET(request: NextRequest) {
    try {
        const code = new URL(request.url).searchParams.get("code") ?? "";

        if (!code?.length) return NextResponse.json({ error: "Missing code" }, { status: 400 });

        const tokenResponse = await fetch("https://discord.com/api/oauth2/token", {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: new URLSearchParams({
                client_id: process.env.DISCORD_CLIENT_ID!,
                client_secret: process.env.DISCORD_CLIENT_SECRET!,
                grant_type: "authorization_code",
                code,
                redirect_uri: "https://share.surf/api/sso/discord",
                scope: "identify email"
            })
        });

        const details: any = await tokenResponse.json();

        if (!tokenResponse.ok) return NextResponse.json({ error: "Unable to exchange code for access token.", details }, { status: 400 });
        if (!details?.access_token?.length) return NextResponse.json({ error: "Token not found.", details }, { status: 400 });
    
        const userResponse = await fetch("https://discord.com/api/users/@me", {
            headers: {
                Authorization: `Bearer ${details.access_token}`,
            }
        });

        const user: any = await userResponse.json();
    
        if (!userResponse.ok) return NextResponse.json({ error: "Unable to fetch user details.", details: user }, { status: 400 });
        if (!user?.id?.length) return NextResponse.json({ error: "User not found.", details: user }, { status: 400 });
    
        if (!user.verified) return NextResponse.json({ error: "Your Discord account is unverified." }, { status: 400 });

        const response = NextResponse.redirect("https://share.surf/");

        const emailAlreadyExists = await emailExists(user.email);

        if (emailAlreadyExists) {
            const existingid = await getUserDiscordIDFromEmail(user.email);

            if (existingid == user.id) {
                const shareUser = await getUserByEmailAddress(user.email);

                if (shareUser.totp_secret?.length) {
                    const mfaResponse = NextResponse.redirect("https://share.surf/mfa");
                    const signedEmail = await encodeJWT({ email: shareUser.email_address });

                    mfaResponse.cookies.set("email", signedEmail, {
                        httpOnly: true,
                        secure: true,
                        maxAge: 3600
                    });

                    return mfaResponse;
                }

                delete shareUser.totp_secret;

                const credentials = await encodeJWT(shareUser);

                response.cookies.set("token", credentials, {
                    httpOnly: true,
                    secure: true,
                    maxAge: 2629746
                });
            }
        } else {
            const newShareUser = await createUser(user.username, user.email, user.id);

            if (newShareUser && user?.id?.length) {
                const createdUser = await getUserByEmailAddress(user.email);

                if (user.avatar?.length) {
                    const avatarResponse = await fetch(`https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png`);
                    const avatarBuffer = await avatarResponse.arrayBuffer();

                    await uploadFile(avatarBuffer, `avatars/${createdUser.user_id}`);
                }

                const avatar = user.avatar?.length ? `https://uploads.share.surf/avatars/${createdUser.user_id}` : "/images/default.jpg";

                delete createdUser.totp_secret;

                const credentials = await encodeJWT({ ...createdUser, avatar });

                response.cookies.set("token", credentials, {
                    httpOnly: true,
                    secure: true,
                    maxAge: 2629746
                });
            }
        }

        return response;
    } catch (ex: any) {
        return NextResponse.json({ error: "An error occurred while exchanging code for access token.", details: ex.message }, { status: 400 });
    }
}

export async function DELETE(_: NextRequest) {
    const response = NextResponse.json({ success: true });
    response.cookies.delete("token");

    return response;
}