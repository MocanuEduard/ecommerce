const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const db     = require('../config/db');

/* ── CREATE CHECKOUT SESSION (Stripe) ────────────────────── */
exports.createCheckoutSession = async (req, res) => {
  const { shippingAddress } = req.body;

  if (!shippingAddress) {
    return res.status(400).json({ message: 'Shipping address required' });
  }

  // get cart
  const { rows: cartItems } = await db.query(
    `SELECT ci.quantity, p.id AS product_id, p.name, p.price,
            p.images, p.stock, p.slug
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     WHERE ci.user_id = $1 AND p.is_active = true`,
    [req.user.id]
  );

  if (!cartItems.length) return res.status(400).json({ message: 'Cart is empty' });

  // check stock
  for (const item of cartItems) {
    if (item.quantity > item.stock) {
      return res.status(400).json({
        message: `${item.name} only has ${item.stock} units in stock`,
      });
    }
  }

  const subtotal = cartItems.reduce(
    (sum, i) => sum + Number(i.price) * i.quantity, 0
  );
  const shippingCost = subtotal >= 100 ? 0 : 9.99;
  const tax          = Number((subtotal * 0.19).toFixed(2)); // 19% VAT (Romania)
  const total        = Number((subtotal + shippingCost + tax).toFixed(2));

  // create order (pending)
  const client = await db.getClient();
  let order;
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `INSERT INTO orders
         (user_id, status, subtotal, shipping_cost, tax, total, shipping_address, payment_status)
       VALUES ($1,'pending',$2,$3,$4,$5,$6,'pending')
       RETURNING *`,
      [req.user.id, subtotal, shippingCost, tax, total, JSON.stringify(shippingAddress)]
    );
    order = rows[0];

    // insert items
    for (const item of cartItems) {
      const image = item.images?.[0] || null;
      await client.query(
        `INSERT INTO order_items (order_id, product_id, name, price, quantity, image_url)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [order.id, item.product_id, item.name, item.price, item.quantity, image]
      );
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    client.release();
    console.error(err);
    return res.status(500).json({ message: 'Failed to create order' });
  }
  client.release();

  // create Stripe session
  const lineItems = cartItems.map(item => ({
    price_data: {
      currency: 'ron',
      unit_amount: Math.round(Number(item.price) * 100),
      product_data: {
        name: item.name,
        images: item.images?.[0]
          ? [`${process.env.FRONTEND_URL}${item.images[0]}`]
          : [],
      },
    },
    quantity: item.quantity,
  }));

  // add shipping as a line item
  if (shippingCost > 0) {
    lineItems.push({
      price_data: {
        currency: 'ron',
        unit_amount: Math.round(shippingCost * 100),
        product_data: { name: 'Shipping' },
      },
      quantity: 1,
    });
  }

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    mode: 'payment',
    customer_email: req.user.email,
    line_items: lineItems,
    metadata: { orderId: order.id },
    success_url: `${process.env.FRONTEND_URL}/order-success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url:  `${process.env.FRONTEND_URL}/cart`,
  });

  // save session id
  await db.query(
    'UPDATE orders SET stripe_session_id = $1 WHERE id = $2',
    [session.id, order.id]
  );

  res.json({ sessionId: session.id, sessionUrl: session.url, orderId: order.id });
};

/* ── STRIPE WEBHOOK ──────────────────────────────────────── */
exports.stripeWebhook = async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const orderId = session.metadata?.orderId;

    if (orderId) {
      const client = await db.getClient();
      try {
        await client.query('BEGIN');

        await client.query(
          `UPDATE orders SET
             status = 'confirmed',
             payment_status = 'paid',
             stripe_payment_id = $1,
             updated_at = NOW()
           WHERE id = $2`,
          [session.payment_intent, orderId]
        );

        // decrement stock
        const { rows: items } = await client.query(
          'SELECT product_id, quantity FROM order_items WHERE order_id = $1', [orderId]
        );
        for (const item of items) {
          await client.query(
            'UPDATE products SET stock = GREATEST(stock - $1, 0) WHERE id = $2',
            [item.quantity, item.product_id]
          );
        }

        // clear cart
        const { rows: order } = await client.query(
          'SELECT user_id FROM orders WHERE id = $1', [orderId]
        );
        if (order[0]?.user_id) {
          await client.query(
            'DELETE FROM cart_items WHERE user_id = $1', [order[0].user_id]
          );
        }

        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        console.error('Webhook DB error:', err);
      } finally {
        client.release();
      }
    }
  }

  res.json({ received: true });
};

/* ── USER ORDERS ─────────────────────────────────────────── */
exports.getMyOrders = async (req, res) => {
  const { rows } = await db.query(
    `SELECT o.*,
            JSON_AGG(JSON_BUILD_OBJECT(
              'id', oi.id, 'name', oi.name, 'price', oi.price,
              'quantity', oi.quantity, 'image_url', oi.image_url
            )) AS items
     FROM orders o
     JOIN order_items oi ON oi.order_id = o.id
     WHERE o.user_id = $1
     GROUP BY o.id
     ORDER BY o.created_at DESC`,
    [req.user.id]
  );
  res.json(rows);
};

/* ── SINGLE ORDER ────────────────────────────────────────── */
exports.getOrder = async (req, res) => {
  const { id } = req.params;
  const { rows } = await db.query(
    `SELECT o.*,
            JSON_AGG(JSON_BUILD_OBJECT(
              'id', oi.id, 'name', oi.name, 'price', oi.price,
              'quantity', oi.quantity, 'image_url', oi.image_url,
              'product_id', oi.product_id
            )) AS items
     FROM orders o
     JOIN order_items oi ON oi.order_id = o.id
     WHERE o.id = $1 AND (o.user_id = $2 OR $3 = 'admin')
     GROUP BY o.id`,
    [id, req.user.id, req.user.role]
  );
  if (!rows.length) return res.status(404).json({ message: 'Order not found' });
  res.json(rows[0]);
};

/* ── ADMIN: ALL ORDERS ───────────────────────────────────── */
exports.adminGetOrders = async (req, res) => {
  const { page = 1, limit = 30, status } = req.query;
  const params  = [];
  const filters = [];

  if (status) {
    params.push(status);
    filters.push(`o.status = $${params.length}`);
  }

  const where  = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
  const offset = (Number(page) - 1) * Number(limit);
  params.push(Number(limit), offset);

  const { rows } = await db.query(
    `SELECT o.*, u.name AS customer_name, u.email AS customer_email,
            COUNT(oi.id)::int AS item_count
     FROM orders o
     LEFT JOIN users u       ON u.id = o.user_id
     LEFT JOIN order_items oi ON oi.order_id = o.id
     ${where}
     GROUP BY o.id, u.name, u.email
     ORDER BY o.created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  const count = await db.query(
    `SELECT COUNT(*)::int AS total FROM orders o ${where}`,
    params.slice(0, params.length - 2)
  );

  res.json({ orders: rows, total: count.rows[0].total });
};

/* ── ADMIN: UPDATE ORDER STATUS ──────────────────────────── */
exports.adminUpdateOrder = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const allowed = ['pending','confirmed','processing','shipped','delivered','cancelled','refunded'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }

  const { rows } = await db.query(
    `UPDATE orders SET status = $1, updated_at = NOW()
     WHERE id = $2 RETURNING *`,
    [status, id]
  );
  if (!rows.length) return res.status(404).json({ message: 'Order not found' });
  res.json(rows[0]);
};

/* ── ADMIN: DASHBOARD STATS ──────────────────────────────── */
exports.adminStats = async (_req, res) => {
  const [revenue, orders, users, products] = await Promise.all([
    db.query(`SELECT COALESCE(SUM(total),0)::numeric AS total_revenue,
                     COALESCE(SUM(CASE WHEN created_at > NOW()-INTERVAL '30 days' THEN total END),0)::numeric AS revenue_30d
              FROM orders WHERE payment_status = 'paid'`),
    db.query(`SELECT COUNT(*)::int AS total,
                     COUNT(CASE WHEN created_at > NOW()-INTERVAL '30 days' THEN 1 END)::int AS last_30d
              FROM orders`),
    db.query(`SELECT COUNT(*)::int AS total FROM users WHERE role = 'customer'`),
    db.query(`SELECT COUNT(*)::int AS total, COUNT(CASE WHEN stock < 5 THEN 1 END)::int AS low_stock FROM products WHERE is_active = true`),
  ]);

  // revenue last 7 days
  const chart = await db.query(
    `SELECT DATE(created_at) AS day, SUM(total)::numeric AS revenue
     FROM orders WHERE payment_status = 'paid' AND created_at > NOW()-INTERVAL '7 days'
     GROUP BY day ORDER BY day`
  );

  res.json({
    revenue:        revenue.rows[0],
    orders:         orders.rows[0],
    users:          users.rows[0],
    products:       products.rows[0],
    revenueChart:   chart.rows,
  });
};
