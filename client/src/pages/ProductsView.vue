<script setup>
import useShopStore from '@/stores/shopStore';
import useProfileStore from '@/stores/profileStore';
import { ref, computed, watch } from 'vue';
import OtpModal from '@/components/OtpModal.vue';
import { useRouter } from 'vue-router';
import { Modal } from 'bootstrap';

const shopStore = useShopStore();
const profileStore = useProfileStore();
const router = useRouter();

const isManager = computed(() => {
    return profileStore.isSuperuser ||
        ['seller', 'admin'].includes(profileStore.userRole);
});

const productToAdd = ref({});
const productToEdit = ref({});

const showOtpModal = ref(false);
const pendingAction = ref(null);

const productsPictureRef = ref();
const productEditPictureRef = ref();
const galleryPictureRef = ref();
const viewImageUrl = ref();
const selectedProductForAlbum = ref({});

const pagesCount = computed(() => {
  return Math.ceil(shopStore.productsTotalCount / shopStore.pageItemsCount);
});

watch(() => shopStore.productsPage, () => {
  shopStore.fetchProducts();
});

function fetchProductsFromFirstPage() {
    if (shopStore.productsPage === 1) {
        shopStore.fetchProducts();
    } else {
        shopStore.productsPage = 1;
    }
}

const nameFilterSearch = ref('');
const nameFilterOpen = ref(false);
const filteredProductsByName = computed(() => {
  const q = nameFilterSearch.value.toLowerCase();
  if (!q) return shopStore.allProducts;
  return shopStore.allProducts.filter(p => p.name.toLowerCase().includes(q));
});
function selectFilterName(p) {
  shopStore.productsFilter.name = p.name;
  nameFilterSearch.value = p.name;
  nameFilterOpen.value = false;
  fetchProductsFromFirstPage();
}
function clearFilterName() {
  shopStore.productsFilter.name = '';
  nameFilterSearch.value = '';
  nameFilterOpen.value = false;
  fetchProductsFromFirstPage();
}

const filterPriceFrom = ref('');
const filterPriceTo = ref('');

let productPriceTimeout = null;

function autoApplyPriceFilters() {
    if (productPriceTimeout) clearTimeout(productPriceTimeout);

    productPriceTimeout = setTimeout(() => {
        shopStore.productsFilter.priceFrom = filterPriceFrom.value;
        shopStore.productsFilter.priceTo = filterPriceTo.value;
        fetchProductsFromFirstPage();
    }, 500);
}

watch(filterPriceFrom, autoApplyPriceFilters);
watch(filterPriceTo, autoApplyPriceFilters);

function clearPriceFilters() {
    filterPriceFrom.value = '';
    filterPriceTo.value = '';
}

const categoryFilterSearch = ref('');
const categoryFilterOpen = ref(false);
const filteredCategories = computed(() => {
  const q = categoryFilterSearch.value.toLowerCase();
  if (!q) return shopStore.allCategories;
  return shopStore.allCategories.filter(c => c.name.toLowerCase().includes(q));
});
function selectFilterCategory(c) {
  shopStore.productsFilter.category = c.id;
  categoryFilterSearch.value = c.name;
  categoryFilterOpen.value = false;
  fetchProductsFromFirstPage();
}
function clearFilterCategory() {
  shopStore.productsFilter.category = '';
  categoryFilterSearch.value = '';
  categoryFilterOpen.value = false;
  fetchProductsFromFirstPage();
}

async function checkOtpBeforeAction(action) {
    if (!profileStore.otpEnabled) {
        if (action.type === 'gallery-add' || action.type === 'gallery-delete') {
            const albumElement = document.getElementById('albumModal');

            if (albumElement && albumElement.classList.contains('show')) {
                const modalClosed = new Promise(resolve => {
                    albumElement.addEventListener(
                        'hidden.bs.modal',
                        resolve,
                        { once: true }
                    );
                });

                const albumModal = Modal.getOrCreateInstance(albumElement);
                albumModal.hide();

                await modalClosed;
            }

            // Убираем оставшееся затемнение Bootstrap
            document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
                backdrop.remove();
            });

            document.body.classList.remove('modal-open');
            document.body.style.removeProperty('overflow');
            document.body.style.removeProperty('padding-right');
        }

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

async function submitProductAdd(fd) {
    const result = await shopStore.addProduct(fd);

    if (result.success) {
        alert('Товар успешно добавлен!');
        productToAdd.value = {};

        if (productsPictureRef.value) {
            productsPictureRef.value.value = '';
        }

        shopStore.productsPage = 1;
        pendingAction.value = null;
    }
}

async function onProductAdd() {
    const fd = new FormData();

    if (productsPictureRef.value?.files[0]) {
        fd.append('picture', productsPictureRef.value.files[0]);
    }

    fd.set('name', productToAdd.value.name);
    fd.set('price', productToAdd.value.price);
    fd.set('category_id', productToAdd.value.category_id);
    fd.set('supplier_id', productToAdd.value.supplier_id);
    fd.set('description', productToAdd.value.description || '');

    if (!await checkOtpBeforeAction({
        type: 'add',
        formData: fd
    })) return;

    await submitProductAdd(fd);
}

async function onRemoveClick(product) {
    
    if (!await checkOtpBeforeAction({
        type: 'delete',
        productId: product.id
    })) return;

    await shopStore.removeProduct(product.id);
}

function onProductEditClick(product) {
  productToEdit.value = { ...product };
}

async function submitProductUpdate(productId, fd) {
    const result = await shopStore.updateProduct(productId, fd);

    if (result.success) {
        alert('Товар успешно обновлён!');
    }
}

async function onUpdateProduct() {
    const fd = new FormData();

    if (productEditPictureRef.value?.files[0]) {
        fd.append('picture', productEditPictureRef.value.files[0]);
    }

    fd.set('name', productToEdit.value.name);
    fd.set('price', productToEdit.value.price);
    fd.set(
        'category_id',
        productToEdit.value.category_id ?? productToEdit.value.category?.id
    );
    fd.set(
        'supplier_id',
        productToEdit.value.supplier_id ?? productToEdit.value.supplier?.id
    );
    fd.set('description', productToEdit.value.description || '');

    const action = {
        type: 'update',
        productId: productToEdit.value.id,
        formData: fd
    };

    const modalElement = document.getElementById('editProductModal');

    if (modalElement && modalElement.classList.contains('show')) {
        const modalClosed = new Promise(resolve => {
            modalElement.addEventListener('hidden.bs.modal', resolve, { once: true });
        });

        Modal.getOrCreateInstance(modalElement).hide();

        await modalClosed;
    }

    if (!await checkOtpBeforeAction(action)) return;

    await submitProductUpdate(action.productId, action.formData);
}

function onImageClick(url) {
  viewImageUrl.value = url;
}

function onOpenAlbum(product) {
  selectedProductForAlbum.value = product;
}

async function onGalleryFileChange() {
    if (!galleryPictureRef.value?.files[0]) return;

    const fd = new FormData();
    fd.append('picture', galleryPictureRef.value.files[0]);
    fd.append('product', selectedProductForAlbum.value.id);

    if (!await checkOtpBeforeAction({
        type: 'gallery-add',
        formData: fd
    })) return;

    const result = await shopStore.addGalleryImage(fd);

    if (result.success) {
        galleryPictureRef.value.value = '';
    }
}

async function onRemoveGalleryImage(image) {

    if (!await checkOtpBeforeAction({
        type: 'gallery-delete',
        image: image
    })) return;

    await shopStore.removeGalleryImage(image);
}

async function onOtpSuccess() {
    if (!pendingAction.value) return;

    const action = pendingAction.value;
    pendingAction.value = null;

    if (action.type === 'add') {
        await submitProductAdd(action.formData);

    } else if (action.type === 'update') {
        await submitProductUpdate(action.productId, action.formData);

    } else if (action.type === 'delete') {
        await shopStore.removeProduct(action.productId);

    } else if (action.type === 'gallery-add') {
        const result = await shopStore.addGalleryImage(action.formData);

        if (result.success) {
            galleryPictureRef.value.value = '';
        }

    } else if (action.type === 'gallery-delete') {
        await shopStore.removeGalleryImage(action.image);
    }
}
</script>

<template>
  <div class="mt-4">
    <h3 class="mb-4">Товары</h3>

    <div class="row mb-3" v-if="isManager">
      <div class="col-md-3">
        <div class="card text-center bg-light">
          <div class="card-body">
            <h5 class="card-title">Всего товаров</h5>
            <p class="card-text fs-4">{{ shopStore.productsStats.count || 0 }}</p>
          </div>
        </div>
      </div>
      <div class="col-md-3">
        <div class="card text-center bg-light">
          <div class="card-body">
            <h5 class="card-title">Средняя цена</h5>
            <p class="card-text fs-4">{{ Number(shopStore.productsStats.avg_price || 0).toFixed(2) }} руб.</p>
          </div>
        </div>
      </div>
      <div class="col-md-3">
        <div class="card text-center bg-light">
          <div class="card-body">
            <h5 class="card-title">Макс. цена</h5>
            <p class="card-text fs-4">{{ shopStore.productsStats.max_price || 0 }} руб.</p>
          </div>
        </div>
      </div>
      <div class="col-md-3">
        <div class="card text-center bg-light">
          <div class="card-body">
            <h5 class="card-title">Мин. цена</h5>
            <p class="card-text fs-4">{{ shopStore.productsStats.min_price || 0 }} руб.</p>
          </div>
        </div>
      </div>
    </div>

   <form v-if="isManager" @submit.prevent.stop="onProductAdd" class="mb-4">
      <div class="row g-2">
        <div class="col"><div class="form-floating">
          <input type="text" class="form-control" v-model="productToAdd.name" required />
          <label>Название</label>
        </div></div>
        <div class="col"><div class="form-floating">
          <input type="number" step="0.01" class="form-control" v-model="productToAdd.price" required />
          <label>Цена</label>
        </div></div>
        <div class="col"><div class="form-floating">
          <input type="text" class="form-control" v-model="productToAdd.description" />
          <label>Описание</label>
        </div></div>
        <div class="col-auto">
          <input class="form-control" type="file" ref="productsPictureRef" />
        </div>
        <div class="col-auto"><div class="form-floating">
          <select class="form-select" v-model="productToAdd.category_id" required>
            <option :value="c.id" v-for="c in shopStore.allCategories" :key="c.id">{{ c.name }}</option>
          </select>
          <label>Категория</label>
        </div></div>
        <div class="col-auto"><div class="form-floating">
          <select class="form-select" v-model="productToAdd.supplier_id" required>
            <option :value="s.id" v-for="s in shopStore.allSuppliers" :key="s.id">{{ s.name }}</option>
          </select>
          <label>Поставщик</label>
        </div></div>
        <div class="col-auto"><button class="btn btn-primary">Добавить</button></div>
      </div>
    </form>

    <div class="row mb-3 g-2 align-items-end">
      <div class="col-md-3 position-relative">
        <div class="input-group">
          <input type="text" class="form-control" v-model="nameFilterSearch" @focus="nameFilterOpen = true" @blur="nameFilterOpen = false" placeholder="Название..." autocomplete="off" />
          <button class="btn btn-outline-secondary" type="button" @click="clearFilterName"><i class="bi bi-x-lg"></i></button>
        </div>
        <div v-if="nameFilterOpen && filteredProductsByName.length" class="position-absolute w-100 bg-white border rounded shadow-sm mt-1" style="max-height: 200px; overflow-y: auto; z-index: 1000;">
          <div v-for="p in filteredProductsByName" :key="p.id" class="px-3 py-2" style="cursor: pointer;" @mousedown.prevent="selectFilterName(p)">
            {{ p.name }}
          </div>
        </div>
      </div>

      <div class="col-md-2">
        <div class="input-group">
          <span class="input-group-text">От</span>
          <input type="number" step="0.01" class="form-control" v-model="filterPriceFrom" placeholder="0" />
        </div>
      </div>

      <div class="col-md-2">
        <div class="input-group">
          <span class="input-group-text">До</span>
          <input type="number" step="0.01" class="form-control" v-model="filterPriceTo" placeholder="99999" />
          <button class="btn btn-outline-secondary" type="button" @click="clearPriceFilters"><i class="bi bi-x-lg"></i></button>
        </div>
      </div>

      <div class="col-md-3 position-relative">
        <div class="input-group">
          <input type="text" class="form-control" v-model="categoryFilterSearch" @focus="categoryFilterOpen = true" @blur="categoryFilterOpen = false" placeholder="Категория..." autocomplete="off" />
          <button class="btn btn-outline-secondary" type="button" @click="clearFilterCategory"><i class="bi bi-x-lg"></i></button>
        </div>
        <div v-if="categoryFilterOpen && filteredCategories.length" class="position-absolute w-100 bg-white border rounded shadow-sm mt-1" style="max-height: 200px; overflow-y: auto; z-index: 1000;">
          <div v-for="c in filteredCategories" :key="c.id" class="px-3 py-2" style="cursor: pointer;" @mousedown.prevent="selectFilterCategory(c)" :class="{ 'bg-primary text-white': shopStore.productsFilter.category === c.id }">
            {{ c.name }}
          </div>
        </div>
      </div>
    </div>

    <table class="table align-middle">
      <thead>
        <tr>
          <th>Название / Описание</th>
          <th class="text-end">Цена</th>
          <th class="text-end">Категория</th>
          <th class="text-center">Фото</th>
          <th class="text-center">Действия</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in shopStore.products" :key="item.id">
          <td>
            <div class="fw-bold">{{ item.name }}</div>
            <div class="text-muted small">{{ item.description }}</div>
          </td>
          <td class="text-end">{{ item.price }} руб.</td>
          <td class="text-end">{{ item.category?.name }}</td>
          <td class="text-center">
            <img v-if="item.picture" :src="item.picture" style="max-height: 50px;" class="rounded"
                 @click="onImageClick(item.picture)" data-bs-toggle="modal" data-bs-target="#viewImageModal" />
          </td>
          <td class="text-center">
            <div class="d-flex gap-2 justify-content-center">
              <button
                  v-if="isManager"
                  class="btn btn-success btn-sm"
                  @click="onProductEditClick(item)"
                  data-bs-toggle="modal"
                  data-bs-target="#editProductModal"
              >
                  <i class="bi bi-pen-fill"></i>
              </button>

              <button
                  v-if="isManager"
                  class="btn btn-danger btn-sm"
                  @click="onRemoveClick(item)"
              >
                  <i class="bi bi-x"></i>
              </button>
              <button class="btn btn-primary btn-sm" @click="onOpenAlbum(item)" data-bs-toggle="modal" data-bs-target="#albumModal">
                Альбом ({{ item.images?.length || 0 }})
              </button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>

    <nav aria-label="Page navigation" v-if="shopStore.productsTotalCount > 10">
      <ul class="pagination justify-content-center">
        <li class="page-item" @click="shopStore.productsPage -= 1" :class="{ disabled: shopStore.productsPage === 1 }">
          <a class="page-link" href="#">Previous</a>
        </li>
        <li @click="shopStore.productsPage = shopStore.productsPage - 1" class="page-item" v-if="shopStore.productsPage - 1 > 0">
          <a class="page-link">{{ shopStore.productsPage - 1 }}</a>
        </li>
        <li class="page-item active" v-if="shopStore.productsPage > 0">
          <span class="page-link">{{ shopStore.productsPage }}</span>
        </li>
        <li @click="shopStore.productsPage = shopStore.productsPage + 1" class="page-item" v-if="shopStore.productsPage + 1 <= pagesCount">
          <a class="page-link">{{ shopStore.productsPage + 1 }}</a>
        </li>
        <li @click="shopStore.productsPage = shopStore.productsPage + 2" class="page-item" v-if="shopStore.productsPage + 2 <= pagesCount">
          <a class="page-link">{{ shopStore.productsPage + 2 }}</a>
        </li>
        <li class="page-item" @click="shopStore.productsPage += 1" :class="{ disabled: shopStore.productsPage === pagesCount }">
          <a class="page-link" href="#">Next</a>
        </li>
      </ul>
    </nav>

    <div class="modal fade" id="editProductModal" tabindex="-1">
      <div class="modal-dialog"><div class="modal-content">
        <div class="modal-header">
          <h1 class="modal-title fs-5">Редактировать</h1>
          <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
        </div>
        <div class="modal-body">
          <div class="form-floating mb-2">
            <input type="text" class="form-control" v-model="productToEdit.name" /><label>Название</label>
          </div>
          <div class="form-floating mb-2">
            <input type="number" step="0.01" class="form-control" v-model="productToEdit.price" /><label>Цена</label>
          </div>
          <div class="form-floating mb-2">
            <input type="text" class="form-control" v-model="productToEdit.description" /><label>Описание</label>
          </div>
          <div class="form-floating mb-2">
            <select class="form-select" v-model="productToEdit.category_id">
              <option :value="c.id" v-for="c in shopStore.allCategories" :key="c.id">{{ c.name }}</option>
            </select><label>Категория</label>
          </div>
          <div class="form-floating mb-2">
            <select class="form-select" v-model="productToEdit.supplier_id">
              <option :value="s.id" v-for="s in shopStore.allSuppliers" :key="s.id">{{ s.name }}</option>
            </select><label>Поставщик</label>
          </div>
          <input type="file" class="form-control" ref="productEditPictureRef" />
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Закрыть</button>
          <button type="button" class="btn btn-primary" @click="onUpdateProduct">Сохранить</button>
        </div>
      </div></div>
    </div>

    <div class="modal fade" id="viewImageModal" tabindex="-1">
      <div class="modal-dialog modal-lg"><div class="modal-content">
        <div class="modal-body text-center">
          <img :src="viewImageUrl" class="img-fluid rounded" style="max-height: 80vh;" alt="" />
        </div>
      </div></div>
    </div>
<div class="modal fade" id="albumModal" tabindex="-1" data-bs-focus="false">
    
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <div class="modal-header">
            <h1 class="modal-title fs-5">Альбом: {{ selectedProductForAlbum.name }}</h1>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <div class="mb-3 d-flex gap-2">
              <input
                  v-if="isManager"
                  type="file"
                  class="form-control"
                  ref="galleryPictureRef"
                  @change="onGalleryFileChange"
              />
            </div>
            <div v-if="selectedProductForAlbum.images?.length > 0">
              <div :key="selectedProductForAlbum.images.length" id="carouselExampleControls" class="carousel slide" data-bs-ride="carousel">
                <div class="carousel-inner">
                  <div v-for="(img, index) in selectedProductForAlbum.images" :key="img.id" class="carousel-item" :class="{ active: index === 0 }">
                    <img :src="img.picture" class="d-block w-100" style="max-height: 400px; object-fit: contain;" alt="...">
                    <div class="text-center mt-2">
                      <button
                          v-if="isManager"
                          class="btn btn-danger btn-sm"
                          @click="onRemoveGalleryImage(img)"
                      >
                          <i class="bi bi-x"></i> Удалить это фото
                      </button>
                    </div>
                  </div>
                </div>
                <button class="carousel-control-prev" type="button" data-bs-target="#carouselExampleControls" data-bs-slide="prev">
                  <span class="carousel-control-prev-icon" aria-hidden="true"></span>
                  <span class="visually-hidden">Предыдущий</span>
                </button>
                <button class="carousel-control-next" type="button" data-bs-target="#carouselExampleControls" data-bs-slide="next">
                  <span class="carousel-control-next-icon" aria-hidden="true"></span>
                  <span class="visually-hidden">Следующий</span>
                </button>
              </div>
            </div>
            <div v-else class="text-muted text-center">Фото пока нет</div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <OtpModal
    v-if="isManager"
    v-model="showOtpModal"
    title="Подтверждение действия с товаром"
    @success="onOtpSuccess"
/>

</template>