const multer = require('multer');
const path = require('path');
const storageService = require('../services/storage.service');
const { BadRequestError } = require('../utils/errors');

// Configure disk storage for local mode
const diskStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, storageService.uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, path.basename(storageService.generateFileKey('trees', file.mimetype)));
  },
});

// Configure memory storage for Supabase mode (avoids writing to ephemeral disk)
const memoryStorage = multer.memoryStorage();

// Dynamic storage adapter: routes to memoryStorage when STORAGE_PROVIDER=supabase, else diskStorage
const dynamicStorage = {
  _handleFile(req, file, cb) {
    const targetStorage = storageService.isSupabase ? memoryStorage : diskStorage;
    targetStorage._handleFile(req, file, cb);
  },
  _removeFile(req, file, cb) {
    const targetStorage = storageService.isSupabase ? memoryStorage : diskStorage;
    targetStorage._removeFile(req, file, cb);
  },
};

// File filter for allowed image MIME types
const fileFilter = (req, file, cb) => {
  if (storageService.supportsPhotoType(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new BadRequestError(
        'Invalid file type. Allowed formats: JPEG, PNG, WEBP',
        'INVALID_FILE_TYPE'
      ),
      false
    );
  }
};

const upload = multer({
  storage: dynamicStorage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

/**
 * Middleware wrapper that handles single image upload if present,
 * while allowing pure JSON requests to pass through cleanly.
 */
const optionalPhotoUpload = (req, res, next) => {
  const contentType = req.headers['content-type'] || '';
  if (contentType.includes('multipart/form-data')) {
    const singleUpload = upload.single('photo');
    return singleUpload(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return next(
              new BadRequestError(
                'File size exceeds 10MB limit',
                'FILE_TOO_LARGE'
              )
            );
          }
          return next(new BadRequestError(err.message, 'UPLOAD_ERROR'));
        }
        return next(err);
      }
      return next();
    });
  }
  return next();
};

module.exports = {
  upload,
  optionalPhotoUpload,
};
