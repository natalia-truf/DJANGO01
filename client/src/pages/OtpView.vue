
<script setup>
import { ref, onMounted } from 'vue';
import useProfileStore from '@/stores/profileStore';

const profileStore = useProfileStore();

const otpCode = ref('');
const errorMessage = ref('');
const successMessage = ref('');
const isLoading = ref(false);
const isSetupMode = ref(false);

onMounted(async () => {
    if (profileStore.otpEnabled) {
        if (!profileStore.otpQrCode) {
            await profileStore.fetchMe();
        }
    } else {
        isLoading.value = true;

        const data = await profileStore.setupOtp();

        if (data.qr_code) {
            isSetupMode.value = true;
        } else {
            errorMessage.value = data.error || 'Не удалось создать QR-код.';
        }

        isLoading.value = false;
    }
});

async function onSetup() {
    errorMessage.value = '';
    successMessage.value = '';
    isLoading.value = true;

    const data = await profileStore.setupOtp();

    if (data.qr_code) {
        isSetupMode.value = true;
    } else {
        errorMessage.value = data.error || 'Не удалось создать QR-код.';
    }

    isLoading.value = false;
}

async function onSubmit() {
    errorMessage.value = '';
    successMessage.value = '';
    isLoading.value = true;

    if (isSetupMode.value) {
        const data = await profileStore.setupOtp(otpCode.value);

        if (data.success) {
            isSetupMode.value = false;
            successMessage.value = 'OTP успешно настроен.';
            otpCode.value = '';
        } else {
            errorMessage.value = data.error || 'Неверный код. Попробуйте ещё раз.';
        }
    } else {
        const success = await profileStore.disableOtp(otpCode.value);

        if (success) {
            successMessage.value = 'OTP отключён.';
            otpCode.value = '';
        } else {
            errorMessage.value = 'Не удалось отключить OTP. Проверьте код.';
        }
    }

    isLoading.value = false;
}
</script>

<template>
    <div class="container mt-4">
        <h2 class="mb-4">Настройка OTP</h2>

        <div v-if="isLoading && !profileStore.otpQrCode" class="text-center">
            <p>Загрузка...</p>
        </div>

        <div v-else class="card p-4">
            <div v-if="isSetupMode">
                <h5>Подключение OTP</h5>
                <p>Отсканируйте QR-код в приложении Google Authenticator:</p>

                <div class="text-center mb-3">
                    <img
                        :src="profileStore.otpQrCode"
                        alt="QR-код для настройки OTP"
                        class="img-fluid border rounded p-2"
                        style="max-width: 250px;"
                    />
                </div>

                <p class="text-muted small">Или введите ключ вручную:</p>

                <div class="alert alert-info text-center font-monospace">
                    {{ profileStore.otpManualKey }}
                </div>

                <p>Введите шестизначный код из приложения для подтверждения настройки.</p>
            </div>

            <div v-else-if="profileStore.otpEnabled">
                <h5>OTP включён</h5>
                <p>Для подтверждения защищённых действий используется одноразовый код.</p>

                <p>Чтобы отключить OTP, введите текущий код из приложения.</p>
            </div>

            <div v-else>
                <h5>OTP отключён</h5>
                <p>Для защиты аккаунта можно настроить OTP.</p>

                <button
                    class="btn btn-primary"
                    @click="onSetup"
                    :disabled="isLoading"
                >
                    Настроить OTP
                </button>
            </div>

            <div v-if="errorMessage" class="alert alert-danger mt-3">
                {{ errorMessage }}
            </div>

            <div v-if="successMessage" class="alert alert-success mt-3">
                {{ successMessage }}
            </div>

            <div v-if="isSetupMode || profileStore.otpEnabled" class="mt-3">
                <input
                    v-model="otpCode"
                    type="text"
                    maxlength="6"
                    inputmode="numeric"
                    class="form-control text-center fs-4"
                    placeholder="000000"
                    @keyup.enter="onSubmit"
                    :disabled="isLoading"
                />

                <button
                    class="btn btn-primary mt-3"
                    @click="onSubmit"
                    :disabled="isLoading || otpCode.length !== 6"
                >
                    {{ isLoading ? 'Проверка...' : (isSetupMode ? 'Подтвердить настройку' : 'Отключить OTP') }}
                </button>
            </div>
        </div>
    </div>
</template>
