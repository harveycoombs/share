import { S3Client, PutObjectCommand, DeleteObjectCommand, DeleteObjectsCommand, HeadObjectCommand, CopyObjectCommand, ListObjectsV2Command, CreateMultipartUploadCommand, UploadPartCommand, ListPartsCommand, CompleteMultipartUploadCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import mime from "mime";

let _client: S3Client | null = null;

function client(): S3Client {
    _client ??= new S3Client({
        region: "auto",
        endpoint: process.env.R2_ENDPOINT!,
        credentials: {
            accessKeyId: process.env.R2_ACCESS_KEY_ID!,
            secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!
        },
        requestChecksumCalculation: "WHEN_REQUIRED",
        responseChecksumValidation: "WHEN_REQUIRED"
    });

    return _client;
}

function bucket(): string {
    return process.env.R2_BUCKET!;
}

export async function getSignedURL(key: string, size: number): Promise<string> {
     const command = new PutObjectCommand({
          Bucket: bucket(),
          Key: key,
          ContentType: mime.getType(key) || "application/octet-stream",
          ContentLength: size
     });

     return await getSignedUrl(client(), command, { expiresIn: 120 });
}

export async function createMultipartUpload(key: string): Promise<string> {
     const { UploadId } = await client().send(new CreateMultipartUploadCommand({
          Bucket: bucket(),
          Key: key,
          ContentType: mime.getType(key) || "application/octet-stream"
     }));

     return UploadId ?? "";
}

export async function getSignedPartURL(key: string, multipartid: string, part: number): Promise<string> {
     const command = new UploadPartCommand({
          Bucket: bucket(),
          Key: key,
          UploadId: multipartid,
          PartNumber: part
     });

     return await getSignedUrl(client(), command, { expiresIn: 120 });
}

export async function completeMultipartUpload(key: string, multipartid: string, size: number): Promise<boolean> {
     const { Parts } = await client().send(new ListPartsCommand({
          Bucket: bucket(),
          Key: key,
          UploadId: multipartid
     }));

     const parts = Parts ?? [];
     const uploadedSize = parts.reduce((total, part) => total + (part.Size ?? 0), 0);

     if (uploadedSize !== size) return false;

     await client().send(new CompleteMultipartUploadCommand({
          Bucket: bucket(),
          Key: key,
          UploadId: multipartid,
          MultipartUpload: { Parts: parts.map(({ PartNumber, ETag }) => ({ PartNumber, ETag })) }
     }));

     return true;
}

export async function uploadFile(body: ArrayBuffer | Uint8Array | Blob, destination: string) {
     let bytes: Uint8Array;

     if (body instanceof Uint8Array) {
          bytes = body;
     } else if (body instanceof Blob) {
          bytes = new Uint8Array(await body.arrayBuffer());
     } else {
          bytes = new Uint8Array(body);
     }

     return await client().send(new PutObjectCommand({
          Bucket: bucket(),
          Key: destination,
          Body: bytes,
          ContentType: mime.getType(destination) || "application/octet-stream"
     }));
}

export async function deleteFile(key: string) {
     return await client().send(new DeleteObjectCommand({
          Bucket: bucket(),
          Key: key
     }));
}

export async function getFileMetadata(key: string) {
     return await client().send(new HeadObjectCommand({
          Bucket: bucket(),
          Key: key
     }));
}

export async function checkFileExists(key: string): Promise<boolean> {
     try {
          await getFileMetadata(key);
          return true;
     } catch (ex: any) {
          if (ex.$metadata?.httpStatusCode === 404) return false;
          throw ex;
     }
}

export async function getAvatarURL(userid: string): Promise<string|null> {
     try {
          const metadata = await getFileMetadata(`avatars/${userid}`);
          return metadata ? `https://uploads.share.surf/avatars/${userid}` : "/images/default.jpg";
     } catch {
          return null;
     }
}

export async function deleteFolder(prefix: string) {
     let token: string | undefined;

     do {
          const page = await client().send(new ListObjectsV2Command({
               Bucket: bucket(),
               Prefix: prefix,
               ContinuationToken: token
          }));

          const objects = (page.Contents ?? []).map(({ Key }) => ({ Key }));

          if (objects.length) {
               const { Errors } = await client().send(new DeleteObjectsCommand({
                    Bucket: bucket(),
                    Delete: { Objects: objects, Quiet: true }
               }));

               if (Errors?.length) throw new Error(Errors[0].Message ?? "Unable to delete files.");
          }

          token = page.IsTruncated ? page.NextContinuationToken : undefined;
     } while (token);
}

export async function moveFile(from: string, to: string) {
     if (from === to) return;

     await client().send(new CopyObjectCommand({
          Bucket: bucket(),
          CopySource: `${bucket()}/${from.split("/").map(encodeURIComponent).join("/")}`,
          Key: to
     }));

     await deleteFile(from);
}
