export type Role = 'GUEST' | 'USER' | 'ADMIN';
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
export type DeliveryType = 'PICKUP' | 'COURIER' | 'POST';

export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface ProductImage {
  id: string;
  url: string;
  sortOrder: number;
  isPrimary: boolean;
}

export interface ProductOption {
  id: string;
  name: string;
  sortOrder: number;
  values: ProductOptionValue[];
}

export interface ProductOptionValue {
  id: string;
  value: string;
  sortOrder: number;
  priceDelta: number;
  stock: number | null;
  colorHex: string | null;
  imageUrl: string | null;
  optionId?: string;
}

export interface ProductOptionValueWithOption extends ProductOptionValue {
  option: {
    id: string;
    name: string;
    sortOrder: number;
  };
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  price: number;
  oldPrice: number | null;
  stock: number;
  isNew: boolean;
  isVisible: boolean;
  createdAt: string;
  category: Category;
  images: ProductImage[];
  optionValues?: ProductOptionValueWithOption[];
  reviewsCount?: number;
  avgRating?: number;
}

export interface User {
  id: string;
  email: string;
  phone: string | null;
  name: string | null;
  role: Role;
}

export interface CartItem {
  id: string;
  quantity: number;
  color: string | null;
  product: Product;
}

export interface OrderItem {
  id: string;
  quantity: number;
  priceSnapshot: number;
  titleSnapshot: string | null;
  slugSnapshot: string | null;
  product: Pick<Product, 'id' | 'slug' | 'title' | 'images'> | null;
}

export interface Order {
  id: string;
  status: OrderStatus;
  statusComment: string | null;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  deliveryType: DeliveryType;
  deliveryAddress: string | null;
  subtotal: number;
  discount: number;
  total: number;
  createdAt: string;
  items: OrderItem[];
}

export interface ReviewImage {
  id: string;
  url: string;
  sortOrder: number;
}

export interface Review {
  id: string;
  rating: number;
  text: string;
  createdAt: string;
  replyText: string | null;
  replyAt: string | null;
  user: Pick<User, 'id' | 'name'>;
  images: ReviewImage[];
}

// API response shapes
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface AuthTokens {
  accessToken: string;
  user: User;
}
