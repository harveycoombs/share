"use server";
import { db } from "@/lib/database";

interface NotificationPreferences {
    email_address_changes?: boolean;
    password_changes?: boolean;
    mfa_changes?: boolean;
}

export async function getNotificationPreferences(userid: string): Promise<NotificationPreferences|null> {
    const result = await db()
        .prepare("SELECT email_address_changes, password_changes, mfa_changes FROM notification_preferences WHERE user_id = ?")
        .bind(userid)
        .first<{ email_address_changes: number|null; password_changes: number|null; mfa_changes: number|null; }>();
          
    if (!result) {
        await insertNotificationPreferences(userid, {
            email_address_changes: true,
            password_changes: true,
            mfa_changes: true
        });

        return await getNotificationPreferences(userid);
    }

    return {
        email_address_changes: (result.email_address_changes === 1),
        password_changes: (result.password_changes === 1),
        mfa_changes: (result.mfa_changes === 1)
    };
}

export async function insertNotificationPreferences(userid: string, preferences: NotificationPreferences): Promise<boolean> {
    const { meta } = await db()
        .prepare("INSERT INTO notification_preferences (email_address_changes, password_changes, mfa_changes, user_id) VALUES(?, ?, ?, ?)")
        .bind(
            preferences.email_address_changes ? 1 : 0, 
            preferences.password_changes ? 1 : 0, 
            preferences.mfa_changes ? 1 : 0, 
            userid
        )
        .run();

    return !!meta.changes;
}

export async function updateNotificationPreferences(userid: string, preferences: NotificationPreferences): Promise<boolean> {
    const { meta } = await db()
        .prepare("UPDATE notification_preferences SET email_address_changes = ?, password_changes = ?, mfa_changes = ? WHERE user_id = ?")
        .bind(
            preferences.email_address_changes ? 1 : 0, 
            preferences.password_changes ? 1 : 0, 
            preferences.mfa_changes ? 1 : 0, 
            userid
        )
        .run();

    return !!meta.changes;
}