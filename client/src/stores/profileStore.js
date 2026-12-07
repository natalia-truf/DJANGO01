
import { defineStore } from "pinia";
import { ref } from "vue";
import axios from "axios";
import useShopStore from './shopStore';

// Настройка CSRF для Django
axios.defaults.xsrfCookieName = 'csrftoken';
axios.defaults.xsrfHeaderName = 'X-CSRFToken';

const useProfileStore = defineStore('profileStore', () => {
    const isAuthenticated = ref(false);
    const userName = ref(null);
    const userRole = ref(null);
    const isSuperuser = ref(false);
    const otpEnabled = ref(false);
    const otpVerified = ref(false);
    const isLoaded = ref(false);

    async function fetchMe() {
        const r = await axios.get('/api/profile/me/');

        isAuthenticated.value = r.data.is_authenticated;
        userName.value = r.data.is_authenticated ? r.data.username : null;
        userRole.value = r.data.is_authenticated ? r.data.role : null;
        isSuperuser.value = r.data.is_authenticated ? r.data.is_superuser : false;
        otpEnabled.value = r.data.is_authenticated ? r.data.otp_enabled : false;

        if (!r.data.is_authenticated) {
            otpVerified.value = false;
        }

        isLoaded.value = true;
    }

    async function login(username, password) {
        const r = await axios.post('/api/profile/login/', {
            username,
            password
        });

        if (r.data.success) {
            await fetchMe();

            const shopStore = useShopStore();

            await shopStore.initializeForUser({
                isAuthenticated: isAuthenticated.value,
                role: userRole.value,
                isSuperuser: isSuperuser.value
            });
        }

        return r.data.success;
    }

    async function register(username, password) {
        const r = await axios.post('/api/profile/register/', {
            username,
            password
        });

        if (r.data.success) {
            await fetchMe();

            const shopStore = useShopStore();

            await shopStore.initializeForUser({
                isAuthenticated: isAuthenticated.value,
                role: userRole.value,
                isSuperuser: isSuperuser.value
            });
        }

        return r.data;
    }

    async function logout() {
        await axios.post('/api/profile/logout/');

        isAuthenticated.value = false;
        userName.value = null;
        userRole.value = null;
        isSuperuser.value = false;
        otpEnabled.value = false;
        otpVerified.value = false;
        isLoaded.value = true;

        const shopStore = useShopStore();

        await shopStore.initializeForUser({
            isAuthenticated: false,
            role: null,
            isSuperuser: false
        });
    }

    async function checkOtpStatus() {
        const r = await axios.get('/api/profile/otp-status/');

        otpVerified.value = r.data.otp_good;

        return otpVerified.value;
    }

    async function verifyOtp(code) {
        const r = await axios.post('/api/profile/otp-login/', {
            key: code
        });

        if (r.data.success) {
            otpVerified.value = true;
        }

        return r.data.success;
    }

    async function setupOtp() {
        const r = await axios.post('/api/profile/otp-setup/');
        return r.data;
    }

    async function disableOtp() {
        await axios.post('/api/profile/otp-disable/');

        otpEnabled.value = false;
        otpVerified.value = false;
    }

    return {
        isAuthenticated,
        userName,
        userRole,
        isSuperuser,
        otpEnabled,
        otpVerified,
        isLoaded,
        fetchMe,
        login,
        register,
        logout,
        checkOtpStatus,
        verifyOtp,
        setupOtp,
        disableOtp
    };
});

export default useProfileStore;