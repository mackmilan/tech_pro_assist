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
        { path: 'erp/produtos', name: 'erp.products', component: ProductsPage },
        { path: 'erp/produtos/novo', name: 'erp.products.create', component: ProductFormPage },
        { path: 'erp/produtos/importar', name: 'erp.products.import', component: ProductImportPage },
        { path: 'erp/produtos/:id/editar', name: 'erp.products.edit', component: ProductFormPage },
        { path: 'erp/categorias', name: 'erp.categories', component: CategoriesPage },
        { path: 'erp/marcas', name: 'erp.brands', component: BrandsPage },
        { path: 'erp/fornecedores', name: 'erp.suppliers', component: SuppliersPage },
        { path: 'erp/condicoes-produto', name: 'erp.conditions', component: ProductConditionsPage },
        { path: 'erp/atributos-produto', name: 'erp.attributes', component: ProductAttributesPage },
        { path: 'erp/atributos-fiscais-produto', name: 'erp.fiscal-attributes', component: ProductFiscalAttributesPage },
        { path: 'erp/atributos-fiscais-produto/novo', name: 'erp.fiscal-attributes.create', component: ProductFiscalAttributeFormPage },
        { path: 'erp/atributos-fiscais-produto/:id/editar', name: 'erp.fiscal-attributes.edit', component: ProductFiscalAttributeFormPage },
        { path: 'erp/compras', name: 'erp.purchase-orders', component: PurchaseOrdersPage },
        { path: 'erp/compras/novo', name: 'erp.purchase-orders.create', component: PurchaseOrderFormPage },
        { path: 'erp/compras/:id/editar', name: 'erp.purchase-orders.edit', component: PurchaseOrderFormPage },
        { path: 'erp/compras/:id/receber', name: 'erp.purchase-orders.receive', component: PurchaseOrderReceivePage },
        { path: 'erp/estoque', name: 'erp.stock', component: StockPage },
        { path: 'erp/estoque/novo-lancamento', name: 'erp.stock.entry', component: StockEntryPage },
        { path: 'erp/localizacoes', name: 'erp.stock-locations', component: StockLocationsPage },
        { path: 'erp/transferencias', name: 'erp.stock-transfers', component: StockTransfersPage },
        { path: 'erp/transferencias/nova', name: 'erp.stock-transfers.create', component: StockTransferFormPage },
        { path: 'erp/inventario', name: 'erp.inventory', component: InventoryPage },
        { path: 'configuracoes/filiais', name: 'settings.branches', component: BranchesPage },
        { path: 'configuracoes/usuarios', name: 'settings.users', component: UsersPage },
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
