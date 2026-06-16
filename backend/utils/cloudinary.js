const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const { Readable } = require('stream');
const path = require('path');
const fs = require('fs');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Test Cloudinary connection on startup
cloudinary.api.ping((error) => {
  if (error) {
    console.error('⚠️  Cloudinary connection failed:', error.message);
  } else {
    console.log('✅ Cloudinary connected successfully');
  }
});

// Ensure local uploads dir exists (safety fallback)
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// ── Custom Cloudinary v2 storage engine for multer ──────────────
// multer-storage-cloudinary does NOT support cloudinary v2.
// We build our own _handleFile / _removeFile storage engine instead.
function bufferToStream(buffer) {
  const readable = new Readable();
  readable.push(buffer);
  readable.push(null);
  return readable;
}

const cloudinaryStorage = {
  _handleFile(req, file, cb) {
    const isImage = file.mimetype.startsWith('image/');
    const safeName = file.originalname
      .replace(/\s+/g, '_')
      .replace(/[^a-zA-Z0-9._-]/g, '');
    const publicId = `task-manager/submissions/${Date.now()}-${safeName}`;

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        public_id:     publicId,
        resource_type: isImage ? 'image' : 'raw',
        folder:        'task-manager/submissions',
      },
      (error, result) => {
        if (error) return cb(error);
        // Expose result on the file object the same way multer-disk does
        cb(null, {
          fieldname:    file.fieldname,
          originalname: file.originalname,
          mimetype:     file.mimetype,
          // secure_url is the full https Cloudinary URL
          path:         result.secure_url,
          filename:     result.public_id,
          size:         result.bytes,
        });
      }
    );

    // Pipe the incoming file stream into the Cloudinary upload stream
    file.stream.pipe(uploadStream);
  },

  _removeFile(req, file, cb) {
    // Called by multer if something goes wrong after _handleFile
    if (file.filename) {
      cloudinary.uploader.destroy(file.filename, cb);
    } else {
      cb(null);
    }
  },
};

// ── Allowed MIME types ───────────────────────────────────────────
const ALLOWED_MIMES = [
  'image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
];

const upload = multer({
  storage: cloudinaryStorage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIMES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new Error(`File type "${file.mimetype}" not allowed. Accepted: images, PDF, Word, PowerPoint, TXT`),
        false
      );
    }
  },
});

module.exports = { cloudinary, upload };
