import { Link } from 'react-router-dom';
import { ShoppingBag, Star } from 'lucide-react';
import { useCart } from '../context/CartContext';
import './ProductCard.css';

const fmt = (n) =>
  new Intl.NumberFormat('ro-RO', { style: 'currency', currency: 'RON' }).format(n);

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const img = product.images?.[0];
  const discount = product.compare_price
    ? Math.round((1 - product.price / product.compare_price) * 100)
    : null;

  return (
    <div className="product-card">
      <Link to={`/shop/${product.slug}`} className="card-img-wrap">
        {img
          ? <img src={img} alt={product.name} loading="lazy" />
          : <div className="card-img-placeholder"><ShoppingBag size={32} /></div>
        }
        {discount && <span className="card-badge">-{discount}%</span>}
        {product.is_featured && !discount && (
          <span className="card-badge featured">Featured</span>
        )}
        {product.stock === 0 && <div className="card-out-overlay">Out of Stock</div>}
      </Link>

      <div className="card-body">
        {product.category_name && (
          <span className="card-category">{product.category_name}</span>
        )}
        <Link to={`/shop/${product.slug}`} className="card-name">
          {product.name}
        </Link>

        {Number(product.avg_rating) > 0 && (
          <div className="card-rating">
            <Star size={12} fill="currentColor" />
            <span>{Number(product.avg_rating).toFixed(1)}</span>
            <span className="rating-count">({product.review_count})</span>
          </div>
        )}

        <div className="card-price-row">
          <div className="card-prices">
            <span className="card-price">{fmt(product.price)}</span>
            {product.compare_price && (
              <span className="card-compare">{fmt(product.compare_price)}</span>
            )}
          </div>

          {product.stock > 0 && (
            <button
              className="card-add-btn"
              onClick={() => addToCart(product.id)}
              title="Add to cart"
            >
              <ShoppingBag size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
