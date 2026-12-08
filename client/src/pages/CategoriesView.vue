
<script setup>
import useShopStore from '@/stores/shopStore';
import useProfileStore from '@/stores/profileStore';
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import OtpModal from '@/components/OtpModal.vue';
import { Modal } from 'bootstrap';

const shopStore = useShopStore();
const profileStore = useProfileStore();
const router = useRouter();

const isManager = computed(() => {
    return profileStore.isSuperuser ||
        ['seller', 'admin'].includes(profileStore.userRole);
});

const categoryToAdd = ref({});
const categoryToEdit = ref({});

const showOtpModal = ref(false);
const pendingAction = ref(null);

const categoriesPictureRef = ref();
const categoryEditPictureRef = ref();
const viewImageUrl = ref();

function onImageClick(url) {
    viewImageUrl.value = url;
}

async function checkOtpBeforeAction(action) {
    if (!profileStore.otpEnabled) {
        await router.push('/otp');
        return false;
    }

    const otpIsValid = await profileStore.checkOtpStatus();

    if (!otpIsValid) {
        pendingAction.value = action;
        showOtpModal.value = true;
        return false;
    }

    return true;
}

async function submitCategoryAdd(formData) {
    const result = await shopStore.addCategory(formData);

    if (result.success) {
        categoryToAdd.value = {};
        categoriesPictureRef.value.value = '';
    }
}

async function onCategoryAdd() {
    const formData = new FormData();

    if (categoriesPictureRef.value?.files[0]) {
        formData.append('picture', categoriesPictureRef.value.files[0]);
    }

    formData.set('name', categoryToAdd.value.name);

    if (!await checkOtpBeforeAction({
        type: 'add',
        formData: formData
    })) return;

    await submitCategoryAdd(formData);
}

async function onRemoveClick(category) {
    if (!await checkOtpBeforeAction({
        type: 'delete',
        categoryId: category.id
    })) return;

    await shopStore.removeCategory(category.id);
}

function onCategoryEditClick(category) {
    categoryToEdit.value = { ...category };
}

async function submitCategoryUpdate(categoryId, formData) {
    await shopStore.updateCategory(categoryId, formData);
}

async function onUpdateCategory() {
    const formData = new FormData();

    if (categoryEditPictureRef.value?.files[0]) {
        formData.append('picture', categoryEditPictureRef.value.files[0]);
    }

    formData.set('name', categoryToEdit.value.name);

    const action = {
        type: 'update',
        categoryId: categoryToEdit.value.id,
        formData: formData
    };

    const modalElement = document.getElementById('editCategoryModal');

    if (modalElement && modalElement.classList.contains('show')) {
        const modalClosed = new Promise(resolve => {
            modalElement.addEventListener('hidden.bs.modal', resolve, { once: true });
        });

        Modal.getOrCreateInstance(modalElement).hide();

        await modalClosed;
    }

    if (!await checkOtpBeforeAction(action)) return;

    await submitCategoryUpdate(action.categoryId, action.formData);
}

async function onOtpSuccess() {
    if (!pendingAction.value) return;

    const action = pendingAction.value;
    pendingAction.value = null;

    if (action.type === 'add') {
        await submitCategoryAdd(action.formData);
    } else if (action.type === 'update') {
        await submitCategoryUpdate(action.categoryId, action.formData);
    } else if (action.type === 'delete') {
        await shopStore.removeCategory(action.categoryId);
    }
}
</script>

<template>
    <div class="mt-4">
        <h3 class="mb-4">Категории</h3>

        <div class="row mb-3" v-if="isManager">
            <div class="col-md-12">
                <div class="card text-center bg-light">
                    <div class="card-body">
                        <h5 class="card-title">Всего категорий</h5>
                        <p class="card-text fs-4">{{ shopStore.categoriesStats.count || 0 }}</p>
                    </div>
                </div>
            </div>
        </div>

        <form v-if="isManager" @submit.prevent.stop="onCategoryAdd" class="mb-4">
            <div class="row g-2 align-items-end">
                <div class="col">
                    <div class="form-floating">
                        <input type="text" class="form-control" v-model="categoryToAdd.name" required />
                        <label>Название</label>
                    </div>
                </div>
                <div class="col-auto">
                    <input class="form-control" type="file" ref="categoriesPictureRef" />
                </div>
                <div class="col-auto">
                    <button class="btn btn-primary w-100">Добавить</button>
                </div>
            </div>
        </form>

        <div class="row mb-3">
            <div class="col-md-12">
                <select class="form-select" v-model="shopStore.categoriesFilter.name"
                    @change="shopStore.fetchCategories">
                    <option value="">Все категории</option>
                    <option :value="c.name" v-for="c in shopStore.allCategories" :key="c.id">
                        {{ c.name }}
                    </option>
                </select>
            </div>
        </div>

        <div v-for="item in shopStore.categories" :key="item.id"
            class="border rounded p-2 mb-2 w-100 bg-white shadow-sm">
            <div class="row align-items-center">

                <div class="col-md-8 col-12 mb-2 mb-md-0 ps-2">
                    {{ item.name }}
                </div>

                <div class="col-md-2 col-6 text-center">
                    <img v-if="item.picture" :src="item.picture"
                        style="max-height: 50px; max-width: 100%; object-fit: cover;"
                        class="rounded"
                        @click="onImageClick(item.picture)"
                        data-bs-toggle="modal"
                        data-bs-target="#viewImageModal" />
                </div>

                <div v-if="isManager" class="col-md-2 col-6 text-end">
                    <div class="d-flex gap-2 justify-content-md-end justify-content-center">
                        <button
                            class="btn btn-success btn-sm"
                            @click="onCategoryEditClick(item)"
                            data-bs-toggle="modal"
                            data-bs-target="#editCategoryModal">
                            <i class="bi bi-pen-fill"></i>
                        </button>

                        <button
                            class="btn btn-danger btn-sm"
                            @click="onRemoveClick(item)">
                            <i class="bi bi-x"></i>
                        </button>
                    </div>
                </div>

            </div>
        </div>

        <div v-if="isManager" class="modal fade" id="editCategoryModal" tabindex="-1">
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header">
                        <h1 class="modal-title fs-5">Редактировать</h1>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="form-floating mb-2">
                            <input type="text" class="form-control" v-model="categoryToEdit.name" />
                            <label>Название</label>
                        </div>
                        <input type="file" class="form-control" ref="categoryEditPictureRef" />
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
                            Закрыть
                        </button>
                        <button type="button" class="btn btn-primary" @click="onUpdateCategory">
                            Сохранить
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <div class="modal fade" id="viewImageModal" tabindex="-1">
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-body text-center">
                        <img :src="viewImageUrl" class="img-fluid rounded"
                            style="max-height: 80vh;" alt="" />
                    </div>
                </div>
            </div>
        </div>
    </div>

    <OtpModal
        v-if="isManager"
        v-model="showOtpModal"
        title="Подтверждение действия с категорией"
        @success="onOtpSuccess"
    />
</template>
