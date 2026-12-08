import LoginPage from '@/pages/LoginPage.vue'
import MainPage from '@/pages/MainPage.vue'
import ProductsView from '@/pages/ProductsView.vue'
import CategoriesView from '@/pages/CategoriesView.vue'
import SuppliersView from '@/pages/SuppliersView.vue'
import PointsView from '@/pages/PointsView.vue'
import OrdersView from '@/pages/OrdersView.vue'

import { createRouter, createWebHistory } from 'vue-router'
import useProfileStore from '@/stores/profileStore'
import useShopStore from '@/stores/shopStore'
import AccessDenied from '@/pages/AccessDenied.vue'
import OtpView from '@/pages/OtpView.vue'

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    linkActiveClass: 'active',
    linkExactActiveClass: 'active-exact',

    routes: [
        { path: '/', component: MainPage },
        { path: '/login', component: LoginPage },
        {
            path: '/otp',
            component: OtpView,
            meta: { requiresAuth: true }
        },

        { path: '/products', component: ProductsView },
        { path: '/categories', component: CategoriesView },
        { path: '/points', component: PointsView },

        {
            path: '/suppliers',
            component: SuppliersView,
            meta: {
                requiresAuth: true,
                requiresManager: true
            }
        },

        {
            path: '/orders',
            component: OrdersView,
            meta: { requiresAuth: true }
        },

        {
            path: '/access-denied',
            component: AccessDenied
        }
    ]
})

router.beforeEach(async (to) => {
    const profileStore = useProfileStore()
    const shopStore = useShopStore()

    if (!profileStore.isLoaded) {
        await profileStore.fetchMe()
    }

    if (to.meta.requiresAuth && !profileStore.isAuthenticated) {
    let message = '';

    if (to.path === '/suppliers') {
        message = 'Чтобы перейти на страницу поставщиков, необходимо авторизоваться.';
    } else if (to.path === '/orders') {
        message = 'Чтобы перейти на страницу заказов, необходимо авторизоваться.';
    }

    return {
        path: '/login',
        query: { message }
    };
}

    if (
        to.meta.requiresManager &&
        !profileStore.isSuperuser &&
        !['admin', 'seller'].includes(profileStore.userRole)
    ) {
        return {
            path: '/access-denied'
        };
    }

    await shopStore.initializeForUser({
        isAuthenticated: profileStore.isAuthenticated,
        role: profileStore.userRole,
        isSuperuser: profileStore.isSuperuser
    })

    return true
})

export default router