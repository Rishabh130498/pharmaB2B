import fs from 'fs';
import path from 'path';

export interface UploadedFile {
  filename: string;
  base64: string; // Base64 representation of file
}

export class UploadService {
  /**
   * Save file to local disk under /uploads/retailers/{retailerId}/
   * Returns the relative url/path to access the file.
   */
  public static async saveFile(retailerId: string, file: UploadedFile): Promise<string> {
    const { filename, base64 } = file;

    // 1. Extract base64 content
    const base64Content = base64.replace(/^data:.+;base64,/, '');
    const buffer = Buffer.from(base64Content, 'base64');

    // 2. Validate Size (Max 5MB = 5 * 1024 * 1024 bytes)
    const sizeInBytes = buffer.length;
    if (sizeInBytes > 5 * 1024 * 1024) {
      throw new Error('File size exceeds maximum limit of 5MB');
    }

    // 3. Validate Mimetype / Extension
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.pdf'];
    const extension = path.extname(filename).toLowerCase();
    if (!allowedExtensions.includes(extension)) {
      throw new Error('Only images (jpg, jpeg, png, webp) and PDFs are allowed');
    }

    // 4. Create Directory if not exists
    // Path should be relative to project root or use an absolute path in uploads folder
    const uploadsDir = path.join(process.cwd(), 'uploads', 'retailers', retailerId);
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    // 5. Generate safe, unique filename
    const uniqueFilename = `${Date.now()}-${path.basename(filename)}`;
    const targetPath = path.join(uploadsDir, uniqueFilename);

    // 6. Write file
    fs.writeFileSync(targetPath, buffer);

    // 7. Return relative URL path
    return `/uploads/retailers/${retailerId}/${uniqueFilename}`;
  }
}
