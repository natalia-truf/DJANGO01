<script setup>
import useShopStore from '@/stores/shopStore';
import useProfileStore from '@/stores/profileStore';
import { ref, computed, watch } from 'vue';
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

const pointToAdd = ref({});
const pointToEdit = ref({});
const showOtpModal = ref(false);
const pendingAction = ref(null);

const pagesCount = computed(() => {
    return Math.ceil(shopStore.pointsTotalCount / shopStore.pageItemsCount);
});

watch(() => shopStore.pointsPage, () => {
  shopStore.fetchPoints();
});

function fetchPointsFromFirstPage() {
    if (shopStore.pointsPage === 1) {
        shopStore.fetchPoints();
    } else {
        shopStore.pointsPage = 1;
    }
}

function getUniquePoints(field) {
  const seen = new Set();

  return shopStore.allPoints.filter(point => {
    const value = String(point[field]).toLowerCase().trim();

    if (seen.has(value)) return false;

    seen.add(value);
    return true;
  });
}

const uniquePointsByName = computed(() => getUniquePoints('name'));
const uniquePointsByAddress = computed(() => getUniquePoints('address'));

const nameFilterSearch = ref('');
const nameFilterOpen = ref(false);

const filteredPointsByName = computed(() => {
  const q = nameFilterSearch.value.toLowerCase();
  if (!q) return uniquePointsByName.value;
  return uniquePointsByName.value.filter(p => p.name.toLowerCase().includes(q));
});

function selectFilterName(p) {
  shopStore.pointsFilter.name = p.name;
  nameFilterSearch.value = p.name;
  nameFilterOpen.value = false;
  fetchPointsFromFirstPage();
}

function clearFilterName() {
  shopStore.pointsFilter.name = '';
  nameFilterSearch.value = '';
  nameFilterOpen.value = false;
  fetchPointsFromFirstPage();
}

function selectFilterAddress(p) {
  shopStore.pointsFilter.address = p.address;
  addressFilterSearch.value = p.address;
  addressFilterOpen.value = false;
  fetchPointsFromFirstPage();
}

function clearFilterAddress() {
  shopStore.pointsFilter.address = '';
  addressFilterSearch.value = '';
  addressFilterOpen.value = false;
  fetchPointsFromFirstPage();
}

const addressFilterSearch = ref('');
const addressFilterOpen = ref(false);

const filteredPointsByAddress = computed(() => {
  const q = addressFilterSearch.value.toLowerCase();
  if (!q) return uniquePointsByAddress.value;
  return uniquePointsByAddress.value.filter(p => p.address.toLowerCase().includes(q));
});

async function submitPointAction(action) {
    if (action.type === 'add') {
        const result = await shopStore.addPoint(action.data);

        if (result.success) {
            pointToAdd.value = {};
            shopStore.pointsPage = 1;
        }

    } else if (action.type === 'update') {
        await shopStore.updatePoint(action.pointId, action.data);

    } else if (action.type === 'delete') {
        await shopStore.removePoint(action.pointId);
    }
}

async function runPointAction(action) {
    if (!profileStore.otpEnabled) {
        await router.push('/otp');
        return;
    }

    const otpIsValid = await profileStore.checkOtpStatus();

    if (!otpIsValid) {
        pendingAction.value = action;
        showOtpModal.value = true;
        return;
    }

    await submitPointAction(action);
}

async function onPointAdd() {
    await runPointAction({
        type: 'add',
        data: { ...pointToAdd.value }
    });
}

async function onRemoveClick(point) {
    await runPointAction({
        type: 'delete',
        pointId: point.id
    });
}

function onPointEditClick(point) {
    pointToEdit.value = { ...point };
}

async function onUpdatePoint() {
    const action = {
        type: 'update',
        pointId: pointToEdit.value.id,
        data: { ...pointToEdit.value }
    };

    const modalElement = document.getElementById('editPointModal');

    if (modalElement && modalElement.classList.contains('show')) {
        const modalClosed = new Promise(resolve => {
            modalElement.addEventListener('hidden.bs.modal', resolve, { once: true });
        });

        modalElement.querySelector('.btn-close').focus();

        Modal.getOrCreateInstance(modalElement).hide();

        await modalClosed;
    }

    await runPointAction(action);
}

async function onOtpSuccess() {
    if (!pendingAction.value) return;

    const action = pendingAction.value;
    pendingAction.value = null;

    await submitPointAction(action);
}
</script>

<template>
  <div class="mt-4">
    <h3 class="mb-4">Точки продажи</h3>

    <div class="row mb-3" v-if="isManager">
      <div class="col-md-12">
        <div class="card text-center bg-light">
          <div class="card-body">
            <h5 class="card-title">Всего точек продажи</h5>
            <p class="card-text fs-4">{{ shopStore.pointsStats.count }}</p>
          </div>
        </div>
      </div>
    </div>

    <form v-if="isManager" @submit.prevent.stop="onPointAdd" class="mb-4">
      <div class="row g-2">
        <div class="col">
          <div class="form-floating">
            <input type="text" class="form-control" v-model="pointToAdd.name" required />
            <label>Название</label>
          </div>
        </div>
        <div class="col">
          <div class="form-floating">
            <input type="text" class="form-control" v-model="pointToAdd.address" required />
            <label>Адрес</label>
          </div>
        </div>
        <div class="col-auto">
          <button class="btn btn-primary">Добавить</button>
        </div>
      </div>
    </form>

    <div class="row mb-3">
      <div class="col-md-6 position-relative">
        <div class="input-group">
          <input 
            type="text" 
            class="form-control" 
            v-model="nameFilterSearch" 
            @focus="nameFilterOpen = true" 
            @blur="nameFilterOpen = false" 
            placeholder="Фильтр по названию..." 
            autocomplete="off" 
          />
          <button class="btn btn-outline-secondary" type="button" @click="clearFilterName">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>
        <div 
          v-if="nameFilterOpen && filteredPointsByName.length" 
          class="position-absolute w-100 bg-white border rounded shadow-sm mt-1" 
          style="max-height: 200px; overflow-y: auto; z-index: 1000;"
        >
          <div 
            v-for="p in filteredPointsByName" 
            :key="p.id" 
            class="px-3 py-2" 
            style="cursor: pointer;" 
           @mousedown.prevent="selectFilterName(p)"
            :class="{ 'bg-primary text-white': shopStore.pointsFilter.name === p.name }"
          >
            {{ p.name }}
          </div>
        </div>
      </div>

      <div class="col-md-6 position-relative">
        <div class="input-group">
          <input 
            type="text" 
            class="form-control" 
            v-model="addressFilterSearch" 
            @focus="addressFilterOpen = true" 
            @blur="addressFilterOpen = false" 
            placeholder="Фильтр по адресу..." 
            autocomplete="off" 
          />
          <button class="btn btn-outline-secondary" type="button" @click="clearFilterAddress">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>
        <div 
          v-if="addressFilterOpen && filteredPointsByAddress.length" 
          class="position-absolute w-100 bg-white border rounded shadow-sm mt-1" 
          style="max-height: 200px; overflow-y: auto; z-index: 1000;"
        >
          <div 
            v-for="p in filteredPointsByAddress" 
            :key="p.id" 
            class="px-3 py-2" 
            style="cursor: pointer;" 
            @mousedown.prevent="selectFilterAddress(p)"
            :class="{ 'bg-primary text-white': shopStore.pointsFilter.address === p.address }"
          >
            {{ p.address }}
          </div>
        </div>
      </div>
    </div>

    <table class="table align-middle">
      <thead>
        <tr>
          <th>Название</th>
          <th>Адрес</th>
          <th class="text-center">Действия</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in shopStore.points" :key="item.id">
          <td>{{ item.name }}</td>
          <td>{{ item.address }}</td>
          <td class="text-center">
            <div v-if="isManager" class="d-flex gap-2 justify-content-center">
              <button
                class="btn btn-success btn-sm"
                @click="onPointEditClick(item)"
                data-bs-toggle="modal"
                data-bs-target="#editPointModal"
              >
                <i class="bi bi-pen-fill"></i>
              </button>

              <button
                class="btn btn-danger btn-sm"
                @click="onRemoveClick(item)"
              >
                <i class="bi bi-x"></i>
              </button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>

    <nav aria-label="Page navigation" v-if="shopStore.pointsTotalCount > 10">
      <ul class="pagination justify-content-center">
        <li class="page-item" @click="shopStore.pointsPage -= 1" :class="{ disabled: shopStore.pointsPage === 1 }">
          <a class="page-link" href="#">Previous</a>
        </li>
        <li @click="shopStore.pointsPage = shopStore.pointsPage - 1" class="page-item" v-if="shopStore.pointsPage - 1 > 0">
          <a class="page-link">{{ shopStore.pointsPage - 1 }}</a>
        </li>
        <li class="page-item active" v-if="shopStore.pointsPage > 0">
          <span class="page-link">{{ shopStore.pointsPage }}</span>
        </li>
        <li @click="shopStore.pointsPage = shopStore.pointsPage + 1" class="page-item" v-if="shopStore.pointsPage + 1 <= pagesCount">
          <a class="page-link">{{ shopStore.pointsPage + 1 }}</a>
        </li>
        <li @click="shopStore.pointsPage = shopStore.pointsPage + 2" class="page-item" v-if="shopStore.pointsPage + 2 <= pagesCount">
          <a class="page-link">{{ shopStore.pointsPage + 2 }}</a>
        </li>
        <li class="page-item" @click="shopStore.pointsPage += 1" :class="{ disabled: shopStore.pointsPage === pagesCount }">
          <a class="page-link" href="#">Next</a>
        </li>
      </ul>
    </nav>

    <div v-if="isManager" class="modal fade" id="editPointModal" tabindex="-1">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h1 class="modal-title fs-5">Редактировать</h1>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <div class="form-floating mb-2">
              <input type="text" class="form-control" v-model="pointToEdit.name" />
              <label>Название</label>
            </div>
            <div class="form-floating mb-2">
              <input type="text" class="form-control" v-model="pointToEdit.address" />
              <label>Адрес</label>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Закрыть</button>
            <button type="button" class="btn btn-primary" @click="onUpdatePoint">
                Сохранить
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
  
  <OtpModal
    v-if="isManager"
    v-model="showOtpModal"
    title="Подтверждение действия с точкой продажи"
    @success="onOtpSuccess"
/>
</template>