import { Resend } from "resend";

import accountChange from "@/templates/account-change.html";
import accountDeleted from "@/templates/account-deleted.html";
import accountSuspended from "@/templates/account-suspended.html";
import dataExport from "@/templates/data-export.html";
import forgotPassword from "@/templates/forgot-password.html";
import layout from "@/templates/layout.html";
import paid from "@/templates/paid.html";
import subscribed from "@/templates/subscribed.html";
import unsubscribed from "@/templates/unsubscribed.html";
import verifyEmail from "@/templates/verify-email.html";

interface EmailParameters {
    to: string;
    subject: string;
    title: string;
    html: string;
    attachments?: any[]
}

const TEMPLATES = {
    "account-change": accountChange,
    "account-deleted": accountDeleted,
    "account-suspended": accountSuspended,
    "data-export": dataExport,
    "forgot-password": forgotPassword,
    paid,
    subscribed,
    unsubscribed,
    "verify-email": verifyEmail
};

export type TemplateName = keyof typeof TEMPLATES;

export default async function sendEmail({ to, subject, title, html, attachments = [] }: EmailParameters): Promise<boolean> {
    try {
        const preparedHTML = layout
            .replaceAll("{{title}}", title)
            .replace("{{year}}", new Date().getFullYear().toString())
            .replace("{{body}}", html);

        const resend = new Resend(process.env.RESEND_API_KEY!);
        const result = await resend.emails.send({ from: "noreply@share.surf", to, subject, attachments, html: preparedHTML });

        if (result.error?.message?.length) throw new Error(result.error.message);

        return !!result?.data;
    } catch (ex: any) {
        throw new Error(`Unable to send email: ${ex.message}`);
    }
}

export async function getTemplate(name: TemplateName, values: Record<string, string> = {}): Promise<string> {
    return TEMPLATES[name].replace(/{{(\w+)}}/g, (match, key) => values[key] ?? match);
}