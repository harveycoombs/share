import * as fs from "fs/promises";
import { Resend } from "resend";

interface EmailParameters {
    to: string;
    subject: string;
    title: string;
    html: string;
    attachments?: any[]
}

export const TEMPLATE_DIR = `${process.cwd()}/templates`;

export default async function sendEmail({ to, subject, title, html, attachments = [] }: EmailParameters): Promise<boolean> {
    let preparedHTML = await fs.readFile(`${TEMPLATE_DIR}/layout.html`, { encoding: "utf-8" });

    preparedHTML = preparedHTML
        .replaceAll("{{title}}", title)
        .replace("{{year}}", new Date().getFullYear().toString())
        .replace("{{body}}", () => html);

    const resend = new Resend(process.env.RESEND_API_KEY!);
    const result = await resend.emails.send({ from: "noreply@share.surf", to, subject, attachments, html: preparedHTML });
    
    if (result.error?.message?.length) throw new Error(result.error.message);

    return !!result?.data;
}

export async function getTemplate(name: string, values: Record<string, string> = {}): Promise<string> {
    const html = await fs.readFile(`${TEMPLATE_DIR}/${name}.html`, { encoding: "utf-8" });
    return html.replace(/{{(\w+)}}/g, (match, key) => values[key] ?? match);
}