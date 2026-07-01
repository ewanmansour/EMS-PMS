import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { AppError } from './errorMiddleware';

// Ensure upload folders exist
const ensureDirExists = (dirPath: string) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const isPhoto = file.mimetype.startsWith('image/');
    const folder = isPhoto ? 'uploads/photos' : 'uploads/documents';
    ensureDirExists(folder);
    cb(null, folder);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (req: any, file: Express.Multer.File, cb: any) => {
  const isImage = file.mimetype.startsWith('image/');
  const isDoc = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png'
  ].includes(file.mimetype);

  if (file.fieldname === 'photo') {
    if (isImage) {
      cb(null, true);
    } else {
      cb(new AppError('Only JPEG, PNG, and GIF image files are allowed for photos.', 400), false);
    }
  } else if (file.fieldname === 'document') {
    if (isDoc) {
      cb(null, true);
    } else {
      cb(new AppError('Only PDF, Word documents, JPEG, or PNG images are allowed for document uploads.', 400), false);
    }
  } else {
    cb(new AppError('Unexpected upload field.', 400), false);
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
});
