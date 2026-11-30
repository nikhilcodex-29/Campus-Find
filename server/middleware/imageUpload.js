import multer from 'multer';
import path from 'path';
import { randomUUID } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import { fileURLToPath } from 'url';
import { fileTypeFromBuffer } from 'file-type';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadDirectory = path.join(
    __dirname,
    '../uploads/items'
);

// Maximum image size: 5 MB
const MAX_FILE_SIZE = 5 * 1024 * 1024;

// Accept only supported image formats
const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp'
];

// Multer memory storage
const storage = multer.memoryStorage();

const upload = multer({
    storage,
    limits: {
        fileSize: MAX_FILE_SIZE,
        files: 1
    },
    fileFilter: (req, file, callback) => {
        if (!allowedTypes.includes(file.mimetype)) {
            return callback(
                new Error('Only JPG, PNG and WEBP images are allowed.')
            );
        }

        callback(null, true);
    }
});

// ==========================================
// IMAGE UPLOAD MIDDLEWARE
// ==========================================

export const uploadItemImage = (req, res, next) => {

    upload.single('image')(req, res, async (error) => {

        if (error) {
            return res.status(400).json({
                success: false,
                message: error.code === 'LIMIT_FILE_SIZE'
                    ? 'Image must not exceed 5 MB.'
                    : error.message
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Please select an image to upload.'
            });
        }

        try {
            // Verify actual file contents, not just extension or MIME type
            const detectedType = await fileTypeFromBuffer(
                req.file.buffer
            );

            if (
                !detectedType ||
                !allowedTypes.includes(detectedType.mime)
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid image file.'
                });
            }

            await mkdir(uploadDirectory, {
                recursive: true
            });

            const filename = `${randomUUID()}.${detectedType.ext}`;

            await writeFile(
                path.join(uploadDirectory, filename),
                req.file.buffer,
                { flag: 'wx' }
            );

            req.uploadedImage = `/uploads/items/${filename}`;

            next();

        } catch (uploadError) {
            console.error('Image upload error:', uploadError);

            return res.status(500).json({
                success: false,
                message: 'Image upload failed.'
            });
        }
    });
};