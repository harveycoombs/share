import jwt from "jsonwebtoken";

export async function authenticate(token: string): Promise<any> {
	return new Promise((resolve, _) => {
		if (!token) {
			resolve(null);
		}

		jwt.verify(token, process.env.JWT_SECRET!, async (ex: any, user: any) => {
			if (ex || !user) {
				resolve(null);
                return;
			}

			resolve(user);
		});
	});
}

export async function createJWT(object: any): Promise<string> {
    return jwt.sign((typeof object === "string") ? object : JSON.stringify(object), process.env.JWT_SECRET!, { expiresIn: "30d" });
}