"use server";
import { db } from "@/lib/database";
import { generateCode, normalizeEmail } from "@/lib/utils";
import { generateHash, verify } from "./passwords";

interface User {
     user_id?: string;
     created_at?: number;
     email_address?: string;
     name?: string;
     password?: string;
     access_code?: number;
     auth_code?: number;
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

export async function getUserByID(userid: string): Promise<User|null> {
     const user = await db()
          .prepare("SELECT user_id, name FROM users WHERE user_id = ? AND status < 3")
          .bind(userid)
          .first<User>();
          
     return user;
}

export async function getUserByEmailAddress(emailAddress: string): Promise<any> {
     const user = await db()
          .prepare("SELECT user_id, name, email_address, stripe_customer_id FROM users WHERE lower(email_address) = lower(?) AND status < 3")
          .bind(emailAddress)
          .first();

     return user;
}

export async function getUserDetails(userid: string): Promise<any> {
     const user = await db()
          .prepare("SELECT user_id, name, email_address, created_at, totp_secret, discord_id, status FROM users WHERE user_id = ? AND status < 3")
          .bind(userid)
          .first();

     return user;
}

export async function getPasswordHash(emailAddress: string): Promise<string> {
     const password = await db()
          .prepare("SELECT password FROM users WHERE lower(email_address) = lower(?) AND status < 3")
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
     const total = await db()
          .prepare("SELECT COUNT(*) AS total FROM users WHERE lower(email_address) = lower(?) AND (? = '' OR user_id != ?) AND status < 3")
          .bind(normalizeEmail(emailAddress), excludeUserId, excludeUserId)
          .first<number>("total");

     return !!total;
}

export async function createUser(name: string, emailAddress: string, password: string|null = null, discordid: string|null = null): Promise<{ success: boolean, duplicate: boolean, code: number|null }> {
     const code = discordid?.length ? null : generateCode();

     try {
          const { meta } = await db()
               .prepare("INSERT INTO users (user_id, created_at, name, email_address, auth_code, password, discord_id, status) VALUES(?, ?, ?, ?, ?, ?, ?)")
               .bind(crypto.randomUUID(), new Date().getTime(), name, normalizeEmail(emailAddress), code, password, discordid, discordid?.length ? UserStatus.Verified : UserStatus.Unverified)
               .run();

          return { success: !!meta.changes, duplicate: false, code };
     } catch (ex: any) {
          if (/UNIQUE constraint failed/i.test(ex?.message ?? "")) return { success: false, duplicate: true, code: null };
          throw ex;
     }
}

export async function updateUser(userid: string, name: string, emailAddress: string): Promise<boolean> {
     const { meta } = await db()
          .prepare("UPDATE users SET name = ?, email_address = ? WHERE user_id = ?")
          .bind(name, normalizeEmail(emailAddress), userid)
          .run();

     return !!meta.changes;
}

export async function updateUserPassword(userid: string, password: string): Promise<boolean> {
     const passwordHash = await generateHash(password);

     const { meta } = await db()
          .prepare("UPDATE users SET password = ? WHERE user_id = ? AND status < 3")
          .bind(passwordHash, userid)
          .run();

     return !!meta.changes;
}

export async function updateUserPasswordByEmail(emailAddress: string, password: string): Promise<boolean> {
     const passwordHash = await generateHash(password);

     const { meta } = await db()
          .prepare("UPDATE users SET password = ? WHERE lower(email_address) = lower(?) AND status < 3")
          .bind(passwordHash, emailAddress)
          .run();

     return !!meta.changes;
}

export async function updateUserStatus(userid: string, status: UserStatus): Promise<boolean> {
     const { meta } = await db()
          .prepare("UPDATE users SET status = ? WHERE user_id = ?")
          .bind(status, userid)
          .run();

     return !!meta.changes;
}

export async function verifyUserAccessCode(emailAddress: string, code: string): Promise<boolean> {
     const total = await db()
          .prepare("SELECT COUNT(*) AS total FROM users WHERE lower(email_address) = lower(?) AND access_code = ?")
          .bind(emailAddress, code)
          .first<number>("total");

     return !!total;
}

export async function updateUserAccessCode(emailAddress: string, code: string|null): Promise<boolean> {
     const { meta } = await db()
          .prepare("UPDATE users SET access_code = ? WHERE lower(email_address) = lower(?)")
          .bind(code, emailAddress)
          .run();

     return !!meta.changes;
}

export async function verifyUserAuthCode(emailAddress: string, code: number): Promise<boolean> {
     const total = await db()
          .prepare("SELECT COUNT(*) AS total FROM users WHERE lower(email_address) = lower(?) AND auth_code = ?")
          .bind(emailAddress, code)
          .first<number>("total");

     return !!total;
}

export async function updateUserAuthCode(emailAddress: string, code: number|null): Promise<boolean> {
     const { meta } = await db()
          .prepare("UPDATE users SET auth_code = ? WHERE lower(email_address) = lower(?)")
          .bind(code, emailAddress)
          .run();

     return !!meta.changes;
}

export async function getUserTOTPSecret(emailAddress: string): Promise<string> {
     const secret = await db()
          .prepare("SELECT totp_secret FROM users WHERE lower(email_address) = lower(?) AND status < 3")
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
          .prepare("SELECT discord_id FROM users WHERE lower(email_address) = lower(?) AND status < 3")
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

export async function resetPassword(emailAddress: string, code: number, password: string): Promise<boolean> {
    const passwordHash = await generateHash(password);

     const { meta } = await db()
          .prepare("UPDATE users SET password = ? WHERE email_address = ? AND auth_code = ?")
          .bind(passwordHash, emailAddress, code)
          .run();
     
     return !!meta.changes;
}

export async function updateUserStripeCustomerID(userid: string, customerid: string): Promise<boolean> {
    const { meta } = await db()
        .prepare("UPDATE users SET stripe_customer_id = ? WHERE user_id = ?")
        .bind(userid)
        .bind(customerid)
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

export async function getSessionUser(userid: string): Promise<any> {
     return db()
          .prepare("SELECT user_id, name, email_address, stripe_customer_id FROM users WHERE user_id = ? AND status < 3")
          .bind(userid)
          .first();
}