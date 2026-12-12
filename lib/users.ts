"use server";
import { db } from "@/lib/database";
import { normalizeEmail, getPastTimestamp } from "@/lib/utils";
import { generateHash, verify } from "./passwords";

interface User {
    user_id?: string;
    created_at?: number;
    email_address?: string;
    name?: string;
    password?: string;
    auth_code?: string;
    totp_secret?: string;
    discord?: string;
    status?: UserStatus;
    stripe_customer_id?: string;
}

export enum UserStatus {
     Unverified,
     Verified,
     Suspended,
     Deleted
}

const DOT_INSENSITIVE_DOMAINS = ["gmail.com", "googlemail.com", "protonmail.com", "proton.me", "pm.me", "protonmail.ch"];

export async function getUserByID(userid: string): Promise<User|null> {
     const user = await db()
          .prepare("SELECT user_id, name FROM users WHERE user_id = ? AND status < 2")
          .bind(userid)
          .first<User>();
          
     return user;
}

export async function getUserByEmailAddress(emailAddress: string): Promise<any> {
     const user = await db()
          .prepare("SELECT user_id, name, email_address, stripe_customer_id, totp_secret FROM users WHERE lower(email_address) = lower(?) AND status < 2")
          .bind(emailAddress)
          .first();

     return user;
}

export async function getUserDetails(userid: string): Promise<any> {
     const user = await db()
          .prepare("SELECT user_id, name, email_address, created_at, totp_secret, discord_id, status FROM users WHERE user_id = ? AND status < 2")
          .bind(userid)
          .first();

     return user;
}

export async function getPasswordHash(emailAddress: string): Promise<string> {
     const password = await db()
          .prepare("SELECT password FROM users WHERE lower(email_address) = lower(?) AND status < 2")
          .bind(emailAddress)
          .first<string>("password");

     return password ?? "";
}

export async function verifyCredentials(emailAddress: string, password: string): Promise<boolean> {
    const hash = await getPasswordHash(emailAddress);

    if (!hash?.length) return false;

    const valid = await verify(password, hash);
    return valid;
}

export async function emailExists(emailAddress: string, excludeUserId: string = ""): Promise<boolean> {
    const name = emailAddress.split("@")[0];
    const provider = emailAddress.split("@")[1];
    const emailAddressNoDots = `${name.replaceAll(".", "")}@${provider}`;

    const statement = DOT_INSENSITIVE_DOMAINS.includes(provider) 
        ? db().prepare("SELECT COUNT(*) AS total FROM users WHERE (lower(email_address) = lower(?) OR lower(email_address) = lower(?)) AND (? = '' OR user_id != ?) AND status < 2").bind(normalizeEmail(emailAddress), normalizeEmail(emailAddressNoDots), excludeUserId, excludeUserId)
        : db().prepare("SELECT COUNT(*) AS total FROM users WHERE lower(email_address) = lower(?) AND (? = '' OR user_id != ?) AND status < 2").bind(normalizeEmail(emailAddress), excludeUserId, excludeUserId);

    const total = await statement.first<number>("total");
    return !!total;
}

export async function createUser(name: string, emailAddress: string, password: string|null = null, discordid: string|null = null): Promise<{ success: boolean, duplicate: boolean, code: string|null }> {
     const code = discordid?.length ? null : crypto.randomUUID();

     try {
          const { meta } = await db()
               .prepare("INSERT INTO users (user_id, created_at, name, email_address, auth_code, auth_code_updated_at, password, discord_id, status) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?)")
               .bind(crypto.randomUUID(), Date.now(), name, normalizeEmail(emailAddress), code, Date.now(), password, discordid, discordid?.length ? UserStatus.Verified : UserStatus.Unverified)
               .run();

          return { success: !!meta.changes, duplicate: false, code };
     } catch (ex: any) {
          if (/UNIQUE constraint failed/i.test(ex?.message ?? "")) return { success: false, duplicate: true, code: null };
          throw ex;
     }
}

export async function updateUser(userid: string, name: string, emailAddress: string): Promise<boolean> {
     const { meta } = await db()
          .prepare("UPDATE users SET name = ?, email_address = ?, updated_at = ? WHERE user_id = ?")
          .bind(name, normalizeEmail(emailAddress), Date.now(), userid)
          .run();

     return !!meta.changes;
}

export async function updateUserPassword(userid: string, password: string): Promise<boolean> {
     const passwordHash = await generateHash(password);

     const { meta } = await db()
          .prepare("UPDATE users SET password = ? WHERE user_id = ? AND status < 2")
          .bind(passwordHash, userid)
          .run();

     return !!meta.changes;
}

export async function updateUserPasswordByEmail(emailAddress: string, password: string): Promise<boolean> {
     const passwordHash = await generateHash(password);

     const { meta } = await db()
          .prepare("UPDATE users SET password = ? WHERE lower(email_address) = lower(?) AND status < 2")
          .bind(passwordHash, emailAddress)
          .run();

     return !!meta.changes;
}

export async function updateUserStatus(identifier: string, status: UserStatus): Promise<boolean> {
     const { meta } = await db()
          .prepare("UPDATE users SET status = ? WHERE (user_id = ? OR email_address = ?) AND status < 2")
          .bind(status, identifier, identifier)
          .run();

     return !!meta.changes;
}

export async function verifyUserAuthCode(emailAddress: string, code: string): Promise<boolean> {
    const total = await db()
        .prepare("SELECT COUNT(*) AS total FROM users WHERE lower(email_address) = lower(?) AND auth_code = ? AND auth_code_updated_at >= ?")
        .bind(emailAddress, code, getPastTimestamp(1800))
        .first<number>("total");

    if (total) {
        await updateUserAuthCode(emailAddress, null);
    }

    return !!total;
}

export async function updateUserAuthCode(emailAddress: string, code: string|null): Promise<boolean> {
     const { meta } = await db()
          .prepare("UPDATE users SET auth_code = ?, auth_code_updated_at = ? WHERE lower(email_address) = lower(?)")
          .bind(code, Date.now(), emailAddress)
          .run();

     return !!meta.changes;
}

export async function getUserTOTPSecret(emailAddress: string): Promise<string> {
     const secret = await db()
          .prepare("SELECT totp_secret FROM users WHERE lower(email_address) = lower(?) AND status < 2")
          .bind(emailAddress)
          .first<string|null>("totp_secret");

     return secret ?? "";
}

export async function updateUserTOTPSettings(userid: string, secret: string): Promise<boolean> {
     const { meta } = await db()
          .prepare("UPDATE users SET totp_secret = ? WHERE user_id = ?")
          .bind(secret, userid)
          .run();
     
     return !!meta.changes;
}

export async function getUserDiscordIDFromEmail(emailAddress: string): Promise<string> {
     const discordid = await db()
          .prepare("SELECT discord_id FROM users WHERE lower(email_address) = lower(?) AND status < 2")
          .bind(emailAddress)
          .first<string|null>("discord_id");

     return discordid ?? "";
}

export async function checkUserPasswordUsage(emailAddress: string): Promise<boolean> {
     const total = await db()
          .prepare("SELECT COUNT(*) AS total FROM users WHERE lower(email_address) = lower(?) AND password IS NOT NULL AND password != ''")
          .bind(emailAddress)
          .first<number>("total");

     return !!total;
}

export async function resetPassword(emailAddress: string, code: string, password: string): Promise<boolean> {
    const passwordHash = await generateHash(password);

    const { meta } = await db()
        .prepare("UPDATE users SET password = ?, auth_code = NULL, updated_at = ? WHERE email_address = ? AND auth_code = ? AND auth_code_updated_at >= ?")
        .bind(passwordHash, Date.now(), emailAddress, code, getPastTimestamp(1800))
        .run();

    return !!meta.changes;
}

export async function getUserStripeCustomerID(userid: string): Promise<string|null> {
    const customerid = await db()
        .prepare("SELECT stripe_customer_id FROM users WHERE user_id = ?")
        .bind(userid)
        .first<string|null>("stripe_customer_id");

    return customerid;
}

export async function updateUserStripeCustomerID(userid: string, customerid: string): Promise<boolean> {
    const { meta } = await db()
        .prepare("UPDATE users SET stripe_customer_id = ? WHERE user_id = ?")
        .bind(customerid, userid)
        .run();

    return !!meta.changes;
}

export async function getUserSecurity(userid: string) {
    const result = await db()
        .prepare("SELECT LENGTH(password) AS using_password, LENGTH(totp_secret) AS using_totp FROM users WHERE user_id = ?")
        .bind(userid)
        .first<{ using_password: number | null, using_totp: number | null }>();

    if (!result) return { usingPassword: false, usingTOTP: false };

    return { usingPassword: !!result.using_password, usingTOTP: !!result.using_totp };
}

export async function getUserUpdatedDate(userid: string): Promise<number|null> {
     const number = await db()
          .prepare("SELECT updated_at FROM users WHERE user_id = ?")
          .bind(userid)
          .first<number|null>("updated_at");

     return number;
}

export async function updateUserUpdatedDateByStripeCustomerID(customerid: string): Promise<boolean> {
    const { meta } = await db()
        .prepare("UPDATE users SET updated_at = ? WHERE stripe_customer_id = ? AND status < 2")
        .bind(Date.now(), customerid)
        .run();

    return !!meta.changes;
}

export async function getUserByStripeCustomerID(customerid: string): Promise<any> {
    const user = await db()
        .prepare("SELECT user_id, name, email_address FROM users WHERE stripe_customer_id = ? AND status < 2")
        .bind(customerid)
        .first();

    return user;
}

export async function getSessionUser(userid: string): Promise<any> {
     return db()
          .prepare("SELECT user_id, name, email_address, stripe_customer_id FROM users WHERE user_id = ? AND status < 2")
          .bind(userid)
          .first();
}