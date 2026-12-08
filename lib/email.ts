import { Resend } from "resend";

interface EmailParameters {
     to: string;
     subject: string;
     html: string;
     attachments?: any[]
}

export default async function sendEmail({ to, subject, html, attachments = [] }: EmailParameters): Promise<boolean> {
     const resend = new Resend(process.env.RESEND_API_KEY!);
     const result = await resend.emails.send({ from: "noreply@share.surf", to, subject, html, attachments });
     
     if (result.error?.message?.length) throw new Error(result.error.message);

     return !!result?.data;
}