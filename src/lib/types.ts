export type Role = "customer" | "merchant" | "driver" | "admin";

export type Profile = {
  id: string;
  full_name: string | null;
  phone: string | null;
  role: Role;
  is_verified: boolean;
  created_at: string;
};

export type Banner = {
  id: string;
  title: string | null;
  image_url: string | null;
  is_active: boolean;
  source_type: "company" | "merchant";
  merchant_id: string | null;
  created_at: string;
};

export type Merchant = {
  id: string;
  owner_id: string;
  shop_name: string;
  category: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  banner_url: string | null;
  is_open: boolean;
  created_at: string;
};

export type Product = {
  id: string;
  merchant_id: string;
  name: string;
  description: string | null;
  price: number;
  promo_price: number | null;
  is_promo_active: boolean;
  image_url: string | null;
  is_available: boolean;
  created_at: string;
};

export type ServiceType = "ride" | "food" | "send";

export type OrderType = "ride" | "food" | "express";

export type OrderStatus =
  | "pending"
  | "accepted"
  | "picking_up"
  | "delivering"
  | "completed"
  | "cancelled";

export type PaymentMethod = "cash" | "qris";
export type PaymentStatus = "unpaid" | "paid";

export type Order = {
  id: string;
  customer_id: string;
  merchant_id: string | null;
  driver_id: string | null;
  order_type: OrderType;
  status: OrderStatus;
  payment_method: string;
  payment_status: PaymentStatus;
  pickup_address: string | null;
  pickup_lat: number | null;
  pickup_lng: number | null;
  dest_lat: number | null;
  dest_lng: number | null;
  delivery_fee: number;
  recipient_name: string | null;
  recipient_phone: string | null;
  driver_lat: number | null;
  driver_lng: number | null;
  created_at: string;
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
};

export type OrderMeta = {
  service: ServiceType;
  pickupName?: string;
  destName?: string;
  destAddress?: string;
  notes?: string;
  promoCode?: string;
  discount?: number;
  subtotal?: number;
  total?: number;
  distanceKm?: number;
  items?: { product_id: string; name: string; price: number; quantity: number }[];
  packageDesc?: string;
  recipientName?: string;
  recipientPhone?: string;
};

export type CartEntry = {
  product_id: string;
  merchant_id: string;
  merchant_name: string;
  name: string;
  price: number;
  original_price: number;
  qty: number;
  image_url?: string | null;
};
