const db = require('../config/db');

/* ── GET CART ────────────────────────────────────────────── */
exports.getCart = async (req, res) => {
  const { rows } = await db.query(
    `SELECT
       ci.id, ci.quantity,
       p.id AS product_id, p.name, p.slug, p.price, p.compare_price,
       p.images, p.stock
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     WHERE ci.user_id = $1 AND p.is_active = true
     ORDER BY ci.created_at DESC`,
    [req.user.id]
  );

  const total = rows.reduce((sum, item) => sum + item.price * item.quantity, 0);
  res.json({ items: rows, total: Number(total.toFixed(2)), count: rows.length });
};

/* ── ADD / UPDATE ────────────────────────────────────────── */
exports.addToCart = async (req, res) => {
  const { product_id, quantity = 1 } = req.body;
  if (!product_id) return res.status(400).json({ message: 'product_id required' });

  const product = await db.query(
    'SELECT id, stock FROM products WHERE id = $1 AND is_active = true',
    [product_id]
  );
  if (!product.rows.length) return res.status(404).json({ message: 'Product not found' });

  const { rows } = await db.query(
    `INSERT INTO cart_items (user_id, product_id, quantity)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, product_id) DO UPDATE
       SET quantity = LEAST(cart_items.quantity + $3, $4)
     RETURNING *`,
    [req.user.id, product_id, Number(quantity), product.rows[0].stock]
  );
  res.status(201).json(rows[0]);
};

/* ── UPDATE QUANTITY ─────────────────────────────────────── */
exports.updateCartItem = async (req, res) => {
  const { id } = req.params;
  const { quantity } = req.body;

  if (Number(quantity) < 1) {
    await db.query(
      'DELETE FROM cart_items WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );
    return res.json({ message: 'Item removed' });
  }

  const { rows } = await db.query(
    `UPDATE cart_items SET quantity = $1
     WHERE id = $2 AND user_id = $3 RETURNING *`,
    [Number(quantity), id, req.user.id]
  );
  if (!rows.length) return res.status(404).json({ message: 'Cart item not found' });
  res.json(rows[0]);
};

/* ── REMOVE ──────────────────────────────────────────────── */
exports.removeCartItem = async (req, res) => {
  const { id } = req.params;
  await db.query(
    'DELETE FROM cart_items WHERE id = $1 AND user_id = $2',
    [id, req.user.id]
  );
  res.json({ message: 'Item removed' });
};

/* ── CLEAR ───────────────────────────────────────────────── */
exports.clearCart = async (req, res) => {
  await db.query('DELETE FROM cart_items WHERE user_id = $1', [req.user.id]);
  res.json({ message: 'Cart cleared' });
};
