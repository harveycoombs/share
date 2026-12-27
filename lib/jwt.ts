import jwt from "jsonwebtoken";

export async function encodeJWT(payload: any): Promise<string> {
    return jwt.sign(payload, process.env.JWT_SECRET!, { expiresIn: "30d" });
}

export async function decodeJWT(token: string): Promise<any> {
	return new Promise((resolve, _) => {
		if (!token) {
			resolve(null);
		}

		jwt.verify(token, process.env.JWT_SECRET!, async (ex: any, decoded: any) => {
			if (ex || !decoded) {
				resolve(null);
                return;
			}

			resolve(decoded);
		});
	});
}

export async function encodeUploadToken(uploadid: string, title: string, size: number): Promise<string> {
    return jwt.sign({ uploadid, title, size }, `${process.env.JWT_SECRET!}:upload`, { expiresIn: "1d" });
}

export async function decodeUploadToken(token: string): Promise<any> {
    try {
        return jwt.verify(token, `${process.env.JWT_SECRET!}:upload`);
    } catch {
        return null;
    }
}
