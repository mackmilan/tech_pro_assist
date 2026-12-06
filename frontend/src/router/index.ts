import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/auth';

import AppLayout from '../layouts/AppLayout.vue';
import LoginPage from '../pages/LoginPage.vue';
import DashboardPage from '../pages/DashboardPage.vue';
import ProductsPage from '../pages/ProductsPage.vue';
import ProductFormPage from '../pages/ProductFormPage.vue';
import ProductImportPage from '../pages/ProductImportPage.vue';
import CategoriesPage from '../pages/CategoriesPage.vue';
import BrandsPage from '../pages/BrandsPage.vue';
import SuppliersPage from '../pages/SuppliersPage.vue';
import ProductConditionsPage from '../pages/ProductConditionsPage.vue';
import ProductAttributesPage from '../pages/ProductAttributesPage.vue';
import ProductFiscalAttributesPage from '../pages/ProductFiscalAttributesPage.vue';
import ProductFiscalAttributeFormPage from '../pages/ProductFiscalAttributeFormPage.vue';
import PurchaseOrdersPage from '../pages/PurchaseOrdersPage.vue';
import PurchaseOrderFormPage from '../pages/PurchaseOrderFormPage.vue';
import PurchaseOrderReceivePage from '../pages/PurchaseOrderReceivePage.vue';
import StockPage from '../pages/StockPage.vue';
import StockEntryPage from '../pages/StockEntryPage.vue';
import StockLocationsPage from '../pages/StockLocationsPage.vue';
import StockTransfersPage from '../pages/StockTransfersPage.vue';
import StockTransferFormPage from '../pages/StockTransferFormPage.vue';
import InventoryPage from '../pages/InventoryPage.vue';
import BranchesPage from '../pages/BranchesPage.vue';
import UsersPage from '../pages/UsersPage.vue';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: LoginPage,
      meta: { public: true },
    },
    {
      path: '/',
      redirect: '/erp',
    },
    {
      path: '/',
      component: AppLayout,
      children: [
        { path: 'erp', name: 'erp.dashboard', component: DashboardPage },
        { path: 'erp/products', name: 'erp.products', component: ProductsPage },
        { path: 'erp/products/new', name: 'erp.products.create', component: ProductFormPage },
        { path: 'erp/products/import', name: 'erp.products.import', component: ProductImportPage },
        { path: 'erp/products/:id/edit', name: 'erp.products.edit', component: ProductFormPage },
        { path: 'erp/categories', name: 'erp.categories', component: CategoriesPage },
        { path: 'erp/brands', name: 'erp.brands', component: BrandsPage },
        { path: 'erp/suppliers', name: 'erp.suppliers', component: SuppliersPage },
        { path: 'erp/product-conditions', name: 'erp.conditions', component: ProductConditionsPage },
        { path: 'erp/product-attributes', name: 'erp.attributes', component: ProductAttributesPage },
        { path: 'erp/product-fiscal-attributes', name: 'erp.fiscal-attributes', component: ProductFiscalAttributesPage },
        { path: 'erp/product-fiscal-attributes/new', name: 'erp.fiscal-attributes.create', component: ProductFiscalAttributeFormPage },
        { path: 'erp/product-fiscal-attributes/:id/edit', name: 'erp.fiscal-attributes.edit', component: ProductFiscalAttributeFormPage },
        { path: 'erp/purchase-orders', name: 'erp.purchase-orders', component: PurchaseOrdersPage },
        { path: 'erp/purchase-orders/new', name: 'erp.purchase-orders.create', component: PurchaseOrderFormPage },
        { path: 'erp/purchase-orders/:id/edit', name: 'erp.purchase-orders.edit', component: PurchaseOrderFormPage },
        { path: 'erp/purchase-orders/:id/receive', name: 'erp.purchase-orders.receive', component: PurchaseOrderReceivePage },
        { path: 'erp/stock', name: 'erp.stock', component: StockPage },
        { path: 'erp/stock/entry', name: 'erp.stock.entry', component: StockEntryPage },
        { path: 'erp/stock-locations', name: 'erp.stock-locations', component: StockLocationsPage },
        { path: 'erp/stock-transfers', name: 'erp.stock-transfers', component: StockTransfersPage },
        { path: 'erp/stock-transfers/new', name: 'erp.stock-transfers.create', component: StockTransferFormPage },
        { path: 'erp/inventory', name: 'erp.inventory', component: InventoryPage },
        { path: 'settings/branches', name: 'settings.branches', component: BranchesPage },
        { path: 'settings/users', name: 'settings.users', component: UsersPage },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/erp',
    },
  ],
});

router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore();
  const token = localStorage.getItem('token');

  if (to.meta.public) {
    if (token) {
      return next('/erp');
    }
    return next();
  }

  if (!token) {
    return next('/login');
  }

  if (!authStore.user) {
    await authStore.fetchCurrentUser();
  }
  if (authStore.branches.length === 0) {
    await authStore.loadBranches();
  }

  next();
});

export default router;
