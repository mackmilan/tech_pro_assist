export interface User {
  id: string;
  name: string;
  email: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Branch {
  id: string;
  name: string;
  code: string;
  document?: string;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Category {
  id: string;
  name: string;
  parentId?: string | null;
  parent?: Category | null;
  children?: Category[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Brand {
  id: string;
  name: string;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Supplier {
  id: string;
  name: string;
  document?: string | null;
  email?: string | null;
  phone?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductCondition {
  id: string;
  name: string;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductAttribute {
  id: string;
  name: string;
  type: 'texto' | 'numero' | 'selecao_unica' | 'selecao_multipla' | 'booleano';
  options?: string[] | null;
  required: boolean;
  differentiateStock: boolean;
  perUnit: boolean;
  active: boolean;
  categories?: Category[];
  categoryIds?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Product {
  id: string;
  sku: string;
  barcode?: string | null;
  name: string;
  description?: string | null;
  salePrice: number;
  costPrice?: number;
  active: boolean;
  isSupply: boolean;
  categoryId?: string | null;
  category?: Category | null;
  brandId?: string | null;
  brand?: Brand | null;
  fiscalAttributes?: ProductFiscalAttribute | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductFiscalAttribute {
  id: string;
  productId?: string | null;
  categoryId?: string | null;
  targetType: 'product' | 'category';
  ncm?: string | null;
  cest?: string | null;
  cfop?: string | null;
  origin?: string | null;
  icmsCst?: string | null;
  icmsRate?: number | null;
  pisCst?: string | null;
  pisRate?: number | null;
  cofinsCst?: string | null;
  cofinsRate?: number | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface StockLocation {
  id: string;
  branchId: string;
  branch?: Branch;
  name: string;
  code: string;
  type: string; // 'storage' | 'showcase' | 'counter' | etc.
  createdAt?: string;
  updatedAt?: string;
}

export interface StockItem {
  id: string;
  stockId: string;
  productId: string;
  product?: Product;
  quantity: number;
  active: boolean;
  attributeValues?: StockItemAttributeValue[];
  units?: StockUnit[];
  createdAt?: string;
  updatedAt?: string;
}

export interface StockItemAttributeValue {
  id: string;
  stockItemId: string;
  productAttributeId: string;
  productAttribute?: ProductAttribute;
  value: any;
  active: boolean;
}

export interface StockUnit {
  id: string;
  stockItemId: string;
  stockLocationId?: string | null;
  stockLocation?: StockLocation | null;
  conditionId?: string | null;
  condition?: ProductCondition | null;
  unitCost: number;
  source?: string | null;
  attributes: Record<string, any>;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface StockMovement {
  id: string;
  branchId: string;
  branch?: Branch;
  stockLocationId: string;
  stockLocation?: StockLocation;
  productId: string;
  product?: Product;
  conditionId?: string | null;
  condition?: ProductCondition | null;
  type: 'in' | 'out' | 'adjustment' | 'transfer_in' | 'transfer_out';
  quantity: number;
  unitCost?: number | null;
  source?: string | null;
  reference?: string | null;
  notes?: string | null;
  createdAt?: string;
}

export interface PurchaseOrderItem {
  id?: string;
  purchaseOrderId?: string;
  productId: string;
  product?: Product;
  quantity: number;
  unitCost: number;
  total: number;
  notes?: string | null;
  active?: boolean;
}

export interface PurchaseOrder {
  id: string;
  branchId: string;
  branch?: Branch;
  supplierId: string;
  supplier?: Supplier;
  number: string;
  status: 'draft' | 'ordered' | 'approved' | 'received' | 'cancelled';
  orderDate: string;
  expectedDeliveryDate?: string | null;
  receivedAt?: string | null;
  paymentMethod?: string | null;
  paymentDueDate?: string | null;
  subtotal: number;
  shippingCost: number;
  discount: number;
  total: number;
  notes?: string | null;
  items: PurchaseOrderItem[];
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface StockTransferItem {
  id?: string;
  stockTransferId?: string;
  productId: string;
  product?: Product;
  fromStockLocationId: string;
  fromStockLocation?: StockLocation;
  toStockLocationId?: string | null;
  toStockLocation?: StockLocation | null;
  quantity: number;
  unitCost: number;
  notes?: string | null;
  stockUnitIds?: string[] | null;
  active?: boolean;
}

export interface StockTransfer {
  id: string;
  fromBranchId: string;
  fromBranch?: Branch;
  toBranchId: string;
  toBranch?: Branch;
  number: string;
  status: 'pending' | 'in_transit' | 'completed' | 'cancelled';
  transferDate: string;
  expectedArrivalDate?: string | null;
  sentAt?: string | null;
  receivedAt?: string | null;
  notes?: string | null;
  items: StockTransferItem[];
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  perPage: number;
  lastPage: number;
}
