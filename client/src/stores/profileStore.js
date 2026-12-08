
import { defineStore } from "pinia";
import { ref } from "vue";
import axios from "axios";
import useShopStore from './shopStore';

axios.defaults.xsrfCookieName = 'csrftoken';
axios.defaults.xsrfHeaderName = 'X-CSRFToken';

const useProfileStore = defineStore('profileStore', () => {
    const isAuthenticated = ref(false);
    const userName = ref(null);
    const userRole = ref(null);
    const isSuperuser = ref(false);
    const otpEnabled = ref(false);
    const otpVerified = ref(false);
    const otpQrCode = ref('');
    const otpManualKey = ref('');
    const isLoaded = ref(false);

    async function fetchMe() {
        const r = await axios.get('/api/profile/me/');
        const authenticated = r.data.is_authenticated;

        isAuthenticated.value = authenticated;
        userName.value = authenticated ? r.data.username : null;
        userRole.value = authenticated ? r.data.role : null;
        isSuperuser.value = authenticated ? r.data.is_superuser : false;
        otpEnabled.value = authenticated ? r.data.otp_enabled : false;

        if (!authenticated) {
            otpVerified.value = false;
            otpQrCode.value = '';
            otpManualKey.value = '';
        }

        isLoaded.value = true;
    }

    async function initializeShop() {
        const shopStore = useShopStore();

        await shopStore.initializeForUser({
            isAuthenticated: isAuthenticated.value,
            role: userRole.value,
            isSuperuser: isSuperuser.value
        });
    }

    async function login(username, password) {
        const r = await axios.post('/api/profile/login/', {
            username,
            password
        });

        if (r.data.success) {
            await fetchMe();
            await initializeShop();
        }

        return r.data.success;
    }

    async function register(username, password, role) {
        const r = await axios.post('/api/profile/register/', {
            username,
            password,
            role
        });

        if (r.data.success) {
            await fetchMe();
            await initializeShop();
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
        otpQrCode.value = '';
        otpManualKey.value = '';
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

    async function setupOtp(code = '') {
        const r = await axios.post('/api/profile/otp-setup/', {
            key: code
        });

        if (r.data.qr_code) {
            otpQrCode.value = r.data.qr_code;
            otpManualKey.value = r.data.manual_key;
        }

        if (r.data.success) {
            otpEnabled.value = true;
            otpVerified.value = true;
        }

        return r.data;
    }

    async function disableOtp(code) {
        const r = await axios.post('/api/profile/otp-disable/', {
            key: code
        });

        if (r.data.success) {
            otpEnabled.value = false;
            otpVerified.value = false;
        }

        return r.data.success;
    }

    return {
        isAuthenticated,
        userName,
        userRole,
        isSuperuser,
        otpEnabled,
        otpVerified,
        otpQrCode,
        otpManualKey,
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
