const express = require('express');
const router  = express.Router();
const multer  = require('multer');
const path    = require('path');
const ctrl    = require('../controllers/productController');
const { authenticate, requireAdmin } = require('../middleware/auth');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../uploads')),
  filename:    (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e6);
    cb(null, unique + path.extname(file.originalname));
  },
});
const upload = multer({
  storage,
  limits: { fileSize: Number(process.env.MAX_FILE_SIZE_MB || 5) * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp|gif/;
    cb(null, allowed.test(path.extname(file.originalname).toLowerCase()));
  },
});

// Public
router.get('/categories',          ctrl.getCategories);
router.get('/',                    ctrl.getProducts);
router.get('/:slug',               ctrl.getProduct);

// Auth users
router.post('/:slug/reviews',      authenticate, ctrl.addReview);

// Admin
router.get('/admin/all',           authenticate, requireAdmin, ctrl.adminGetProducts);
router.post('/',                   authenticate, requireAdmin, upload.array('images', 8), ctrl.createProduct);
router.put('/:id',                 authenticate, requireAdmin, upload.array('images', 8), ctrl.updateProduct);
router.delete('/:id',              authenticate, requireAdmin, ctrl.deleteProduct);

module.exports = router;
