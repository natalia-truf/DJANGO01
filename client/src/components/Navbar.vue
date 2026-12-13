
<script setup>
import useProfileStore from '@/stores/profileStore';
import { storeToRefs } from 'pinia';
import { useRouter } from 'vue-router';

const profileStore = useProfileStore();
const router = useRouter();

const {
    isAuthenticated,
    userName,
    userRole,
    isSuperuser
} = storeToRefs(profileStore);

const isManager = () => {
    return isSuperuser.value ||
        ['seller', 'admin'].includes(userRole.value);
};

async function onLogoutButtonClick() {
    await profileStore.logout();
    router.push('/login');
}
</script>

<template>
    <nav class="navbar navbar-expand-sm bg-body-tertiary">
        <div class="container-fluid">
            <router-link class="navbar-brand" to="/products">
                Магазин одежды
            </router-link>

            <button
                class="navbar-toggler"
                type="button"
                data-bs-toggle="collapse"
                data-bs-target="#navbarNav"
            >
                <span class="navbar-toggler-icon"></span>
            </button>

            <div
                class="collapse navbar-collapse w-100 justify-content-between"
                id="navbarNav"
            >
                <ul class="navbar-nav">
                    <li class="nav-item">
                        <router-link class="nav-link" to="/products">
                            Товары
                        </router-link>
                    </li>

                    <li class="nav-item">
                        <router-link class="nav-link" to="/categories">
                            Категории
                        </router-link>
                    </li>

                    <li v-if="isManager()" class="nav-item">
                        <router-link class="nav-link" to="/suppliers">
                            Поставщики
                        </router-link>
                    </li>

                    <li class="nav-item">
                        <router-link class="nav-link" to="/points">
                            Точки продажи
                        </router-link>
                    </li>

                    <li v-if="isAuthenticated" class="nav-item">
                        <router-link class="nav-link" to="/orders">
                            Заказы
                        </router-link>
                    </li>
                    
                    <li v-if="isAuthenticated" class="nav-item">
                        <router-link class="nav-link" to="/otp">
                            OTP
                        </router-link>
                    </li>

                    <li v-if="!isAuthenticated" class="nav-item">
                        <router-link class="nav-link" to="/login">
                            Вход
                        </router-link>
                    </li>

                    <li v-if="isSuperuser" class="nav-item">
                        <a
                            class="nav-link"
                            href="http://127.0.0.1:8000/admin/"
                        >
                            Админка
                        </a>
                    </li>
                </ul>

                <div>
                    <span v-if="isAuthenticated">
                        Авторизован: {{ userName }}
                    </span>

                    <button
                        v-if="isAuthenticated"
                        class="btn btn-outline-success ms-2"
                        @click="onLogoutButtonClick"
                    >
                        Выйти
                    </button>
                </div>
            </div>
        </div>
    </nav>
</template>
