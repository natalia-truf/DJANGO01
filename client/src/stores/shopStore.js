import { defineStore } from "pinia";
import { ref } from "vue";
import axios from "axios";

import { notify } from "@kyvg/vue3-notification";

function showError(error) {
    const data = error.response?.data;

    if (data) {
        const message = Object.values(data).flat().join(' ');
        notify({
            type: 'error',
            text: message
        });
    } else {
        notify({
            type: 'error',
            text: 'Произошла ошибка. Попробуйте ещё раз.'
        });
    }
}

const useShopStore = defineStore("ShopStore", () => {
    let lastInitializedKey = null;

    const products = ref([]);
    const categories = ref([]);
    const suppliers = ref([]);
    const points = ref([]);
    const orders = ref([]);

    const allCategories = ref([]);
    const allSuppliers = ref([]);
    const allPoints = ref([]);
    const allProducts = ref([]);

    const productsStats = ref({});
    const suppliersStats = ref({});
    const categoriesStats = ref({});
    const pointsStats = ref({});
    const ordersStats = ref({});

    const productsPage = ref(1);
    const productsTotalCount = ref(0);
    const suppliersPage = ref(1);
    const suppliersTotalCount = ref(0);
    const pointsPage = ref(1);
    const pointsTotalCount = ref(0);
    const ordersPage = ref(1);
    const ordersTotalCount = ref(0);
    const pageItemsCount = ref(10);

    const productsFilter = ref({
        name: '',
        category: '',
        supplier: '',
        priceFrom: '',
        priceTo: ''
    });

    const categoriesFilter = ref({ name: '' });
    const suppliersFilter = ref({ name: '', phone: '' });
    const pointsFilter = ref({ name: '', address: '' });

    const ordersFilter = ref({
        product: '',
        point: '',
        orderId: '',
        quantity: '',
        totalPriceFrom: '',
        totalPriceTo: ''
    });

    async function fetchAllCategories() {
        const r = await axios.get("/api/categories/");
        allCategories.value = r.data.results || r.data;
    }

    async function fetchAllSuppliers() {
        const r = await axios.get("/api/suppliers/", {
            params: { page_size: 10000 }
        });
        allSuppliers.value = r.data.results || r.data;
    }

    async function fetchAllPoints() {
        const r = await axios.get("/api/points/", {
            params: { page_size: 10000 }
        });
        allPoints.value = r.data.results || r.data;
    }

    async function fetchAllProducts() {
        const r = await axios.get("/api/products/", {
            params: { page_size: 10000 }
        });
        allProducts.value = r.data.results || r.data;
    }

    async function fetchProducts() {
        const r = await axios.get("/api/products/", {
            params: {
                page: productsPage.value,
                name: productsFilter.value.name,
                category: productsFilter.value.category,
                supplier: productsFilter.value.supplier,
                price_from: productsFilter.value.priceFrom,
                price_to: productsFilter.value.priceTo
            }
        });

        products.value = r.data.results || r.data;
        productsTotalCount.value = r.data.count || 0;
    }

    async function fetchProductsStats() {
        const r = await axios.get("/api/products/stats/");
        productsStats.value = r.data;
    }

    async function refreshProducts() {
        await Promise.all([
            fetchProducts(),
            fetchProductsStats()
        ]);
    }

    async function addProduct(formData) {
        return axios.post('/api/products/', formData)
            .then(async response => {
                await refreshProducts();

                return {
                    success: true,
                    data: response.data
                };
            }, error => {
                showError(error);

                return {
                    success: false
                };
            });
    }

    async function removeProduct(id) {
        return axios.delete(`/api/products/${id}/`)
            .then(async () => {
                await refreshProducts();
                return { success: true };
            }, error => {
                showError(error);
                return { success: false };
            });
    }

    async function updateProduct(id, formData) {
        return axios.put(`/api/products/${id}/`, formData)
            .then(async response => {
                await refreshProducts();

                return {
                    success: true,
                    data: response.data
                };
            }, error => {
                showError(error);
                return { success: false };
            });
    }
    async function fetchCategories() {
        const r = await axios.get("/api/categories/", {
            params: { name: categoriesFilter.value.name }
        });

        categories.value = r.data.results || r.data;
    }

    async function fetchCategoriesStats() {
        const r = await axios.get("/api/categories/stats/");
        categoriesStats.value = r.data;
    }

    async function refreshCategories() {
        await Promise.all([
            fetchCategories(),
            fetchCategoriesStats(),
            fetchAllCategories()
        ]);
    }

    async function addCategory(formData) {
        return axios.post('/api/categories/', formData)
            .then(async () => {
                await refreshCategories();
                return { success: true };
            }, error => {
                showError(error);
                return { success: false };
            });
    }

    async function removeCategory(id) {
        return axios.delete(`/api/categories/${id}/`)
            .then(async () => {
                await refreshCategories();
                return { success: true };
            }, error => {
                showError(error);
                return { success: false };
            });
    }

    async function updateCategory(id, formData) {
        return axios.put(`/api/categories/${id}/`, formData)
            .then(async () => {
                await refreshCategories();
                return { success: true };
            }, error => {
                showError(error);
                return { success: false };
            });
    }

    async function fetchSuppliers() {
        const r = await axios.get("/api/suppliers/", {
            params: {
                page: suppliersPage.value,
                name: suppliersFilter.value.name,
                phone: suppliersFilter.value.phone
            }
        });

        suppliers.value = r.data.results || r.data;
        suppliersTotalCount.value = r.data.count || 0;
    }

    async function fetchSuppliersStats() {
        const r = await axios.get("/api/suppliers/stats/");
        suppliersStats.value = r.data;
    }

    async function refreshSuppliers() {
        await Promise.all([
            fetchSuppliers(),
            fetchSuppliersStats(),
            fetchAllSuppliers()
        ]);
    }

    async function addSupplier(formData) {
        return axios.post('/api/suppliers/', formData)
            .then(async () => {
                await refreshSuppliers();
                return { success: true };
            }, error => {
                showError(error);
                return { success: false };
            });
    }

    async function removeSupplier(id) {
        return axios.delete(`/api/suppliers/${id}/`)
            .then(async () => {
                await refreshSuppliers();
                return { success: true };
            }, error => {
                showError(error);
                return { success: false };
            });
    }

    async function updateSupplier(id, formData) {
        return axios.put(`/api/suppliers/${id}/`, formData)
            .then(async () => {
                await refreshSuppliers();
                return { success: true };
            }, error => {
                showError(error);
                return { success: false };
            });
    }

    async function fetchPoints() {
        const r = await axios.get("/api/points/", {
            params: {
                page: pointsPage.value,
                name: pointsFilter.value.name,
                address: pointsFilter.value.address
            }
        });

        points.value = r.data.results || r.data;
        pointsTotalCount.value = r.data.count || 0;
    }

    async function fetchPointsStats() {
        const r = await axios.get("/api/points/stats/");
        pointsStats.value = r.data;
    }

    async function refreshPoints() {
        await Promise.all([
            fetchPoints(),
            fetchPointsStats(),
            fetchAllPoints()
        ]);
    }

    async function addPoint(formData) {
        return axios.post('/api/points/', formData)
            .then(async () => {
                await refreshPoints();
                return { success: true };
            }, error => {
                showError(error);
                return { success: false };
            });
    }

    async function removePoint(id) {
        return axios.delete(`/api/points/${id}/`)
            .then(async () => {
                await refreshPoints();
                return { success: true };
            }, error => {
                showError(error);
                return { success: false };
            });
    }

    async function updatePoint(id, formData) {
        return axios.put(`/api/points/${id}/`, formData)
            .then(async () => {
                await refreshPoints();
                return { success: true };
            }, error => {
                showError(error);
                return { success: false };
            });
    }

    async function fetchOrders() {
        const params = {
            page: ordersPage.value
        };

        if (ordersFilter.value.product) {
            params.product = ordersFilter.value.product;
        }

        if (ordersFilter.value.point) {
            params.point = ordersFilter.value.point;
        }

        if (ordersFilter.value.orderId) {
            params.order_id = ordersFilter.value.orderId;
        }

        if (ordersFilter.value.quantity) {
            params.quantity = ordersFilter.value.quantity;
        }

        if (ordersFilter.value.totalPriceFrom) {
            params.price_from = ordersFilter.value.totalPriceFrom;
        }

        if (ordersFilter.value.totalPriceTo) {
            params.price_to = ordersFilter.value.totalPriceTo;
        }

        const r = await axios.get("/api/orders/", { params });

        orders.value = r.data.results || r.data;
        ordersTotalCount.value = r.data.count || 0;
    }

    async function fetchOrdersStats() {
        const r = await axios.get("/api/orders/stats/");
        ordersStats.value = r.data;
    }

    async function refreshOrders() {
        await Promise.all([
            fetchOrders(),
            fetchOrdersStats()
        ]);
    }

    async function addOrder(formData) {
    return axios.post('/api/orders/', formData)
        .then(async () => {
            await refreshOrders();

            return {
                success: true
            };
        }, error => {
            showError(error);

            return {
                success: false
            };
        });
}

    async function removeOrder(id) {
        return axios.delete(`/api/orders/${id}/`)
            .then(async () => {
                await refreshOrders();
                return { success: true };
            }, error => {
                showError(error);
                return { success: false };
            });
    }

    async function updateOrder(id, formData) {
        return axios.put(`/api/orders/${id}/`, formData)
            .then(async () => {
                await refreshOrders();
                return { success: true };
            }, error => {
                showError(error);
                return { success: false };
            });
    }

    async function initializeForUser({
        isAuthenticated = false,
        role = null,
        isSuperuser = false
    } = {}) {
        const isManager = isSuperuser || ['admin', 'seller'].includes(role);
        const key = `${isAuthenticated}-${role}-${isSuperuser}`;

        if (lastInitializedKey === key) {
            return;
        }

        if (!isAuthenticated) {
            orders.value = [];
            ordersStats.value = {};
            allProducts.value = [];
        }

        if (!isManager) {
            suppliers.value = [];
            allSuppliers.value = [];
            suppliersStats.value = {};
            productsStats.value = {};
            categoriesStats.value = {};
            pointsStats.value = {};
        }

        await Promise.all([
            fetchProducts(),
            fetchCategories(),
            fetchPoints(),
            fetchAllCategories(),
            fetchAllPoints()
        ]);

        if (isAuthenticated) {
            await Promise.all([
                fetchOrders(),
                fetchOrdersStats(),
                fetchAllProducts()
            ]);
        }

        if (isManager) {
            await Promise.all([
                fetchSuppliers(),
                fetchSuppliersStats(),
                fetchProductsStats(),
                fetchCategoriesStats(),
                fetchPointsStats(),
                fetchAllSuppliers()
            ]);
        }

        lastInitializedKey = key;
    }

    async function addGalleryImage(formData) {
        return axios.post("/api/productimages/", formData)
            .then(async () => {
                await refreshProducts();
                return { success: true };
            }, error => {
                showError(error);
                return { success: false };
            });
    }

    async function removeGalleryImage(image) {
        return axios.delete(`/api/productimages/${image.id}/`)
            .then(async () => {
                await refreshProducts();
                return { success: true };
            }, error => {
                showError(error);
                return { success: false };
            });
    }

    return {
        products, categories, suppliers, points, orders,

        allCategories, allSuppliers, allPoints, allProducts,

        productsStats, suppliersStats, pointsStats, ordersStats, categoriesStats,

        productsPage, productsTotalCount, productsFilter,
        suppliersPage, suppliersTotalCount, suppliersFilter,
        pointsPage, pointsTotalCount, pointsFilter,
        ordersPage, ordersTotalCount, ordersFilter,
        categoriesFilter,
        pageItemsCount,

        fetchProducts, fetchProductsStats,
        fetchCategories, fetchCategoriesStats,
        fetchSuppliers, fetchSuppliersStats,
        fetchPoints, fetchPointsStats,
        fetchOrders, fetchOrdersStats,
        initializeForUser,

        fetchAllCategories, fetchAllSuppliers, fetchAllPoints, fetchAllProducts,

        addProduct, removeProduct, updateProduct,
        addCategory, removeCategory, updateCategory,
        addSupplier, removeSupplier, updateSupplier,
        addPoint, removePoint, updatePoint,
        addOrder, removeOrder, updateOrder,

        addGalleryImage, removeGalleryImage
    };
});

export default useShopStore;
