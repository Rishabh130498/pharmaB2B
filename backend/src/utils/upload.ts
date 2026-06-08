import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import dotenv from 'dotenv';

dotenv.config();

const accountId = process.env.R2_ACCOUNT_ID;
const accessKeyId = process.env.R2_ACCESS_KEY_ID;
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
const bucketName = process.env.R2_BUCKET_NAME || 'pharma-b2b';
const customDomain = process.env.R2_PUBLIC_CUSTOM_DOMAIN;

// Dev mock validation check
const isMock =
  !(process.env.R2_ENDPOINT || accountId) ||
  !accessKeyId ||
  !secretAccessKey ||
  accessKeyId === 'your-r2-access-key-id' ||
  secretAccessKey === 'your-r2-secret-access-key';

let s3Client: S3Client | null = null;

if (!isMock) {
  s3Client = new S3Client({
    region: 'auto',
    endpoint: process.env.R2_ENDPOINT || `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: accessKeyId!,
      secretAccessKey: secretAccessKey!,
    },
    forcePathStyle: true,
  });
}

export interface PresignedUrlResult {
  uploadUrl: string;
  publicUrl: string;
}

/**
 * Generate a presigned upload URL for direct client file uploads to Cloudflare R2
 */
export async function getPresignedUrl(
  filename: string,
  contentType: string
): Promise<PresignedUrlResult> {
  const fileKey = `licenses/${Date.now()}-${filename}`;

  if (isMock) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[DEVELOPMENT] Mocking Cloudflare R2 upload URL for: ${filename}`);
      return {
        uploadUrl: `https://mock-r2-upload.cloudflarestorage.com/${bucketName}/${fileKey}?signature=mock_sig_12345`,
        publicUrl: `https://pub-mock-domain.r2.dev/${fileKey}`,
      };
    }
  }

  if (!s3Client) {
    throw new Error('S3 client has not been configured correctly.');
  }

  try {
    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: fileKey,
      ContentType: contentType,
    });

    // Generate sign URL with 1-hour expiration window
    const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 3600 });

    const cdnBase = customDomain || `https://${bucketName}.r2.dev`;
    const publicUrl = `${cdnBase}/${fileKey}`;

    return {
      uploadUrl,
      publicUrl,
    };
  } catch (error: any) {
    console.error('Error generating R2 presigned URL:', error.message);
    throw new Error('Failed to generate upload authorization URL.');
  }
}
