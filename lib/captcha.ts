export async function verifyCaptcha(token?: string|null): Promise<boolean> {
    if (!token?.length) return false;

    const response = await fetch("https://hcaptcha.com/siteverify", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ response: token, secret: process.env.HCAPTCHA_SECRET_KEY! }),
    });

    if (!response.ok) return false;

    const { success }: any = await response.json();
    return success;
}