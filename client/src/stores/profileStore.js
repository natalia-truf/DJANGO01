
import { defineStore } from "pinia";
import { ref } from "vue";
import axios from "axios";
import useShopStore from './shopStore';


axios.interceptors.request.use((config) => {
    const access = localStorage.getItem('access');

    if (access) {
        config.headers.Authorization = `Bearer ${access}`;
    }

    return config;
});

axios.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        if (
            error.response &&
            error.response.status === 401 &&
            originalRequest &&
            !originalRequest._retry &&
            !originalRequest.url.includes('/api/token/refresh/')
        ) {
            originalRequest._retry = true;

            const refresh = localStorage.getItem('refresh');

            if (refresh) {
                const response = await axios.post('/api/token/refresh/', {
                    refresh: refresh
                });

                const newAccess = response.data.access;

                localStorage.setItem('access', newAccess);

                originalRequest.headers.Authorization = `Bearer ${newAccess}`;

                return axios(originalRequest);
            }

            localStorage.removeItem('access');
            localStorage.removeItem('refresh');
        }

        return Promise.reject(error);
    }
);


const useProfileStore = defineStore('profileStore', () => {
    const isAuthenticated = ref(false);
    const userName = ref(null);
    const userRole = ref(null);
    const isSuperuser = ref(false);
    const otpEnabled = ref(false);
    const otpVerified = ref(false);
    const isLoaded = ref(false);

    function saveTokens(access, refresh) {
        localStorage.setItem('access', access);
        localStorage.setItem('refresh', refresh);

        axios.defaults.headers.common['Authorization'] = `Bearer ${access}`;
    }

    function removeTokens() {
        localStorage.removeItem('access');
        localStorage.removeItem('refresh');

        delete axios.defaults.headers.common['Authorization'];
    }

    async function fetchMe() {
        const access = localStorage.getItem('access');

        if (access) {
            axios.defaults.headers.common['Authorization'] = `Bearer ${access}`;
        }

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
        })

        if (r.data.success) {
            saveTokens(r.data.access, r.data.refresh)

            await fetchMe()

            const shopStore = useShopStore()

            await shopStore.initializeForUser({
                isAuthenticated: isAuthenticated.value,
                role: userRole.value,
                isSuperuser: isSuperuser.value
            })
        }

        return r.data.success
    }

    async function register(username, password, role) {
        const r = await axios.post('/api/profile/register/', {
            username,
            password,
            role
        })

        if (r.data.success) {
            saveTokens(r.data.access, r.data.refresh)

            await fetchMe()

            const shopStore = useShopStore()

            await shopStore.initializeForUser({
                isAuthenticated: isAuthenticated.value,
                role: userRole.value,
                isSuperuser: isSuperuser.value
            })
        }

        return r.data
    }

    async function logout() {
        removeTokens()

        isAuthenticated.value = false
        userName.value = null
        userRole.value = null
        isSuperuser.value = false
        otpEnabled.value = false
        otpVerified.value = false
        isLoaded.value = true

        const shopStore = useShopStore()

        await shopStore.initializeForUser({
            isAuthenticated: false,
            role: null,
            isSuperuser: false
        })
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
        const r = await axios.get('/api/profile/otp-setup/');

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
