const db      = require('../config/db');
const slugify = require('slugify');

/* ── LIST / SEARCH ───────────────────────────────────────── */
exports.getProducts = async (req, res) => {
  const {
    category, search, minPrice, maxPrice,
    sort = 'created_at', order = 'desc',
    page = 1, limit = 20, featured,
  } = req.query;

  const params  = [];
  const filters = ['p.is_active = true'];

  if (category) {
    params.push(category);
    filters.push(`c.slug = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    filters.push(`(p.name ILIKE $${params.length} OR p.description ILIKE $${params.length})`);
  }
  if (minPrice) {
    params.push(Number(minPrice));
    filters.push(`p.price >= $${params.length}`);
  }
  if (maxPrice) {
    params.push(Number(maxPrice));
    filters.push(`p.price <= $${params.length}`);
  }
  if (featured === 'true') filters.push('p.is_featured = true');

  const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';

  const allowedSort  = { price: 'p.price', name: 'p.name', created_at: 'p.created_at', rating: 'avg_rating' };
  const allowedOrder = ['asc', 'desc'];
  const safeSort  = allowedSort[sort]  || 'p.created_at';
  const safeOrder = allowedOrder.includes(order) ? order : 'desc';

  const offset = (Number(page) - 1) * Number(limit);
  params.push(Number(limit), offset);

  const sql = `
    SELECT
      p.*,
      c.name  AS category_name,
      c.slug  AS category_slug,
      ROUND(COALESCE(AVG(r.rating),0),1) AS avg_rating,
      COUNT(DISTINCT r.id)::int          AS review_count
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN reviews    r ON r.product_id = p.id
    ${where}
    GROUP BY p.id, c.name, c.slug
    ORDER BY ${safeSort} ${safeOrder}
    LIMIT $${params.length - 1} OFFSET $${params.length}
  `;

  const countSql = `
    SELECT COUNT(DISTINCT p.id)::int AS total
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    ${where}
  `;

  const [products, count] = await Promise.all([
    db.query(sql, params),
    db.query(countSql, params.slice(0, params.length - 2)),
  ]);

  res.json({
    products: products.rows,
    pagination: {
      total:       count.rows[0].total,
      page:        Number(page),
      limit:       Number(limit),
      totalPages:  Math.ceil(count.rows[0].total / Number(limit)),
    },
  });
};

/* ── SINGLE PRODUCT ──────────────────────────────────────── */
exports.getProduct = async (req, res) => {
  const { slug } = req.params;
  const { rows } = await db.query(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
            ROUND(COALESCE(AVG(r.rating),0),1) AS avg_rating,
            COUNT(DISTINCT r.id)::int AS review_count
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     LEFT JOIN reviews    r ON r.product_id = p.id
     WHERE p.slug = $1 AND p.is_active = true
     GROUP BY p.id, c.name, c.slug`,
    [slug]
  );
  if (!rows.length) return res.status(404).json({ message: 'Product not found' });

  // fetch reviews separately
  const reviews = await db.query(
    `SELECT r.*, u.name AS user_name, u.avatar_url
     FROM reviews r JOIN users u ON u.id = r.user_id
     WHERE r.product_id = $1 ORDER BY r.created_at DESC`,
    [rows[0].id]
  );

  res.json({ ...rows[0], reviews: reviews.rows });
};

/* ── GET CATEGORIES ──────────────────────────────────────── */
exports.getCategories = async (_req, res) => {
  const { rows } = await db.query(
    'SELECT * FROM categories ORDER BY name'
  );
  res.json(rows);
};

/* ── ADD REVIEW ──────────────────────────────────────────── */
exports.addReview = async (req, res) => {
  const { slug } = req.params;
  const { rating, title, body } = req.body;

  const product = await db.query(
    'SELECT id FROM products WHERE slug = $1 AND is_active = true', [slug]
  );
  if (!product.rows.length) return res.status(404).json({ message: 'Product not found' });

  const productId = product.rows[0].id;

  const { rows } = await db.query(
    `INSERT INTO reviews (user_id, product_id, rating, title, body)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id, product_id) DO UPDATE
       SET rating = $3, title = $4, body = $5
     RETURNING *`,
    [req.user.id, productId, rating, title, body]
  );
  res.status(201).json(rows[0]);
};

/* ── ADMIN: CREATE PRODUCT ───────────────────────────────── */
exports.createProduct = async (req, res) => {
  const {
    name, description, price, compare_price,
    stock, category_id, tags, is_featured,
  } = req.body;

  let images = [];
  if (req.files?.length) {
    images = req.files.map(f => `/uploads/${f.filename}`);
  }

  const slug = slugify(name, { lower: true, strict: true });

  const { rows } = await db.query(
    `INSERT INTO products
       (name, slug, description, price, compare_price, stock, category_id, images, tags, is_featured)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     RETURNING *`,
    [
      name, slug, description,
      Number(price), compare_price ? Number(compare_price) : null,
      Number(stock) || 0,
      category_id || null,
      JSON.stringify(images),
      JSON.stringify(tags ? (Array.isArray(tags) ? tags : [tags]) : []),
      is_featured === 'true' || is_featured === true,
    ]
  );
  res.status(201).json(rows[0]);
};

/* ── ADMIN: UPDATE PRODUCT ───────────────────────────────── */
exports.updateProduct = async (req, res) => {
  const { id } = req.params;
  const {
    name, description, price, compare_price,
    stock, category_id, tags, is_featured, is_active,
    existingImages,
  } = req.body;

  let images = existingImages
    ? (Array.isArray(existingImages) ? existingImages : [existingImages])
    : [];
  if (req.files?.length) {
    images = [...images, ...req.files.map(f => `/uploads/${f.filename}`)];
  }

  const slug = name ? slugify(name, { lower: true, strict: true }) : undefined;

  const { rows } = await db.query(
    `UPDATE products SET
       name          = COALESCE($1, name),
       slug          = COALESCE($2, slug),
       description   = COALESCE($3, description),
       price         = COALESCE($4, price),
       compare_price = $5,
       stock         = COALESCE($6, stock),
       category_id   = COALESCE($7, category_id),
       images        = $8,
       tags          = COALESCE($9, tags),
       is_featured   = COALESCE($10, is_featured),
       is_active     = COALESCE($11, is_active),
       updated_at    = NOW()
     WHERE id = $12
     RETURNING *`,
    [
      name || null, slug || null, description || null,
      price ? Number(price) : null,
      compare_price !== undefined ? (compare_price ? Number(compare_price) : null) : undefined,
      stock !== undefined ? Number(stock) : null,
      category_id || null,
      JSON.stringify(images),
      tags ? JSON.stringify(Array.isArray(tags) ? tags : [tags]) : null,
      is_featured !== undefined ? is_featured === 'true' || is_featured === true : null,
      is_active !== undefined ? is_active === 'true' || is_active === true : null,
      id,
    ]
  );
  if (!rows.length) return res.status(404).json({ message: 'Product not found' });
  res.json(rows[0]);
};

/* ── ADMIN: DELETE PRODUCT ───────────────────────────────── */
exports.deleteProduct = async (req, res) => {
  const { id } = req.params;
  await db.query(
    'UPDATE products SET is_active = false WHERE id = $1', [id]
  );
  res.json({ message: 'Product deactivated' });
};

/* ── ADMIN: ALL PRODUCTS ─────────────────────────────────── */
exports.adminGetProducts = async (req, res) => {
  const { page = 1, limit = 50, search } = req.query;
  const params  = [];
  const filters = [];

  if (search) {
    params.push(`%${search}%`);
    filters.push(`p.name ILIKE $${params.length}`);
  }

  const where  = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
  const offset = (Number(page) - 1) * Number(limit);
  params.push(Number(limit), offset);

  const { rows } = await db.query(
    `SELECT p.*, c.name AS category_name
     FROM products p LEFT JOIN categories c ON c.id = p.category_id
     ${where}
     ORDER BY p.created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  const count = await db.query(
    `SELECT COUNT(*)::int AS total FROM products p ${where}`,
    params.slice(0, params.length - 2)
  );

  res.json({ products: rows, total: count.rows[0].total });
};
