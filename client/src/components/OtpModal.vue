
<script setup>
import useProfileStore from '@/stores/profileStore';
import { ref, computed } from 'vue';

const profileStore = useProfileStore();

const props = defineProps({
    modelValue: Boolean,
    title: { type: String, default: 'Подтверждение OTP' }
});

const emit = defineEmits(['update:modelValue', 'success']);

const otpCode = ref('');
const errorMessage = ref('');
const isLoading = ref(false);

const isOpen = computed({
    get: () => props.modelValue,
    set: (val) => emit('update:modelValue', val)
});

async function onSubmit() {
    errorMessage.value = '';
    isLoading.value = true;

    const success = await profileStore.verifyOtp(otpCode.value);

    if (success) {
        isOpen.value = false;
        otpCode.value = '';
        emit('success');
    } else {
        errorMessage.value = 'Неверный код. Попробуйте ещё раз.';
    }

    isLoading.value = false;
}

function closeModal() {
    isOpen.value = false;
    otpCode.value = '';
    errorMessage.value = '';
}
</script>

<template>
    <div
        v-if="isOpen"
        class="modal show d-block"
        tabindex="-1"
        style="z-index: 1060;"
        @click.self="closeModal"
    >
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">{{ title }}</h5>
                    <button
                        type="button"
                        class="btn-close"
                        @click="closeModal"
                    ></button>
                </div>

                <div class="modal-body">
                    <p>Введите 6-значный код из приложения:</p>

                    <div v-if="errorMessage" class="alert alert-danger mt-2">
                        {{ errorMessage }}
                    </div>

                    <input
                        v-model="otpCode"
                        type="text"
                        maxlength="6"
                        class="form-control text-center fs-4"
                        placeholder="000000"
                        inputmode="numeric"
                        @keyup.enter="onSubmit"
                        :disabled="isLoading"
                    />
                </div>

                <div class="modal-footer">
                    <button
                        type="button"
                        class="btn btn-secondary"
                        @click="closeModal"
                    >
                        Отмена
                    </button>

                    <button
                        type="button"
                        class="btn btn-primary"
                        @click="onSubmit"
                        :disabled="isLoading || otpCode.length !== 6"
                    >
                        {{ isLoading ? 'Проверка...' : 'Подтвердить' }}
                    </button>
                </div>
            </div>
        </div>
    </div>

    <div
        v-if="isOpen"
        class="modal-backdrop fade show"
        style="z-index: 1055;"
    ></div>
</template>
