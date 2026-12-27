import { db } from "@/lib/database";

import { generateRandomString } from "@/lib/utils";
import { generateHash } from "@/lib/passwords";
import { UPLOADS_PAGE_SIZE } from "@/lib/constants";

interface Upload {
     upload_id?: string;
     created_at?: number;
     ip_address?: string;
     user_id?: string;
     title?: string;
     files?: number;
     size?: number;
     content_type?: string;
     password?: string;
     views?: number;
     access_id?: string;
     expires_at?: number;
}

export async function getUploadHistory(userid: string, search: string = "", page: number = 0): Promise<Upload[]> {
     const { results } = await db()
          .prepare("SELECT upload_id, access_id, created_at AS upload_date, ip_address, user_id, title, files, size, content_type, views FROM uploads WHERE user_id = ? AND (title LIKE ? OR ? = '') ORDER BY created_at DESC LIMIT ? OFFSET ?")
          .bind(userid, `%${search}%`, search, UPLOADS_PAGE_SIZE, page * UPLOADS_PAGE_SIZE)
          .all<Upload>();

     return results || [];
}

export async function getAllUploads(userid: string): Promise<Upload[]> {
     const { results } = await db()
          .prepare("SELECT upload_id, access_id, created_at AS upload_date, ip_address, user_id, title, files, size, content_type, views FROM uploads WHERE user_id = ? ORDER BY created_at DESC")
          .bind(userid)
          .all<Upload>();

     return results || [];
}

export async function insertUploadHistory(userid: string | null | undefined, title: string, ip: string, files: number, size: number, password: string, contentType: string, expiration: number): Promise<string> {
    const passwordHash = password?.length ? await generateHash(password) : "";

    let accessid = generateRandomString();

    while (await checkAccessIDExists(accessid)) {
        accessid = generateRandomString();
    }

    const expiresAt = new Date();
    expiresAt.setSeconds(expiresAt.getSeconds() + expiration);

    const { meta } = await db()
        .prepare("INSERT INTO uploads (upload_id, created_at, access_id, user_id, title, ip_address, files, size, password, content_type, views, expires_at) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)")
        .bind(crypto.randomUUID(), Date.now(), accessid, userid ?? null, title, ip, files, size, passwordHash, contentType, expiresAt.getTime())
        .run();

    return meta.changes ? accessid : "";
}

export async function deleteUpload(userid: string, uploadid: string): Promise<boolean> {
     const { meta } = await db()
          .prepare("DELETE FROM uploads WHERE user_id = ? AND upload_id = ?")
          .bind(userid, uploadid)
          .run();
     
     return !!meta.changes;
}

export async function deleteUploadFromAccessID(accessid: string): Promise<boolean> {
     const { meta } = await db()
          .prepare("DELETE FROM uploads WHERE access_id = ?")
          .bind(accessid)
          .run();
     
     return !!meta.changes;
}

export async function renameUpload(userid: string, id: string, name: string): Promise<boolean> {
     const { meta } = await db()
          .prepare("UPDATE uploads SET title = ? WHERE user_id = ? AND upload_id = ?")
          .bind(name, userid, id)
          .run();

     return !!meta.changes;
}

export async function getUploadDetails(accessid: string): Promise<Upload|null> {
     return await db()
          .prepare("SELECT title, password, expires_at FROM uploads WHERE access_id = ?")
          .bind(accessid)
          .first<Upload>();
}

export async function incrementUploadViews(id: string): Promise<boolean> {
     const { meta } = await db()
          .prepare("UPDATE uploads SET views = COALESCE(views, 0) + 1 WHERE access_id = ?")
          .bind(id)
          .run();

     return !!meta.changes;
}

export async function checkAccessIDExists(accessid: string): Promise<boolean> {
     const total = await db()
          .prepare("SELECT COUNT(*) AS total FROM uploads WHERE access_id = ?")
          .bind(accessid)
          .first<number>("total");
     
     return !!total;
}

export async function getUserUpload(userid: string, id: string): Promise<{ access_id: string, title: string } | null> {
     return await db()
          .prepare("SELECT access_id, title FROM uploads WHERE user_id = ? AND upload_id = ?")
          .bind(userid, id)
          .first<{ access_id: string, title: string }>();
}

export async function getTotalUploadsThisMonth(userid: string, ip: string): Promise<any> {
    const now = new Date();
    const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    const result = await db()
        .prepare("SELECT COUNT(*) AS total, SUM(size) AS size FROM uploads WHERE (user_id = ? OR ip_address = ?) AND created_at >= ?")
        .bind(userid, ip, currentMonth)
        .first<{ total: number, size: number }>();

    return { ...result, currentMonth };
}

export async function getTotalUserUploadsThisMonth(userid: string): Promise<any> {
    const now = new Date();
    const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    const result = await db()
        .prepare("SELECT COUNT(*) AS total, SUM(size) AS size FROM uploads WHERE user_id = ? AND created_at >= ?")
        .bind(userid, currentMonth)
        .first<{ total: number, size: number }>();

    return { ...result, currentMonth };
}
