import { apiService } from '../api/client';

export interface UploadOptions {
  fileUri: string;
  folder: string;
  maxSizeMB?: number;
  onProgress?: (progress: number) => void;
}

/**
 * Upload an image/file to Cloudflare R2 via a presigned URL
 */
export async function uploadImage(
  fileUri: string,
  folder: string,
  onProgress?: (progress: number) => void
): Promise<string> {
  if (!fileUri) {
    throw new Error('No file URI provided for upload.');
  }

  // Parse filename and content type
  const filename = fileUri.split('/').pop() || `file_${Date.now()}.jpg`;
  let contentType = 'image/jpeg';
  if (filename.toLowerCase().endsWith('.png')) {
    contentType = 'image/png';
  } else if (filename.toLowerCase().endsWith('.pdf')) {
    contentType = 'application/pdf';
  }

  console.log(`[UploadService] Initiating upload for ${filename} to folder ${folder}`);

  try {
    // 1. Get presigned URL from backend
    const response = await apiService.post('/upload/presigned-url', {
      filename,
      contentType,
      folder,
    });

    if (!response.data?.success || !response.data?.data) {
      throw new Error(response.data?.error?.message || 'Failed to acquire upload authorization.');
    }

    const { uploadUrl, publicUrl } = response.data.data;

    // 2. Upload directly to Cloudflare R2
    // If it's a mock URL, simulate upload progress to avoid network failure
    if (uploadUrl.includes('mock-r2-upload') || uploadUrl.includes('pub-mock-domain')) {
      console.log('[UploadService] Mock upload URL detected. Simulating progress...');
      return new Promise<string>((resolve) => {
        let pct = 0;
        const interval = setInterval(() => {
          pct += 20;
          if (onProgress) onProgress(pct);
          if (pct >= 100) {
            clearInterval(interval);
            console.log('[UploadService] Simulated upload complete. URL:', publicUrl);
            resolve(publicUrl);
          }
        }, 150);
      });
    }

    // Real binary PUT upload using XMLHttpRequest
    return new Promise<string>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', uploadUrl);
      xhr.setRequestHeader('Content-Type', contentType);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          const percentage = Math.round((event.loaded / event.total) * 100);
          onProgress(percentage);
        }
      };

      xhr.onload = () => {
        if (xhr.status === 200) {
          console.log('[UploadService] Upload complete. Public URL:', publicUrl);
          resolve(publicUrl);
        } else {
          console.error('[UploadService] Upload failed with status:', xhr.status);
          reject(new Error(`Server rejected upload (Status: ${xhr.status})`));
        }
      };

      xhr.onerror = (err) => {
        console.error('[UploadService] Network error during upload:', err);
        reject(new Error('Network connectivity issue. Failed to upload file.'));
      };

      // Native React Native file upload schema
      xhr.send({
        uri: fileUri,
        type: contentType,
        name: filename,
      } as any);
    });
  } catch (err: any) {
    console.error('[UploadService] Error during upload pipeline:', err.message);
    throw err;
  }
}
