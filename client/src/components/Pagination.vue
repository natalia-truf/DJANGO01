<script setup>
const props = defineProps({
    currentPage: Number,
    totalCount: Number,
    pageSize: Number
});

const emit = defineEmits(['page-change']);

const pagesCount = Math.ceil(props.totalCount / props.pageSize);
</script>

<template>
    <nav aria-label="Page navigation" v-if="totalCount > pageSize">
        <ul class="pagination justify-content-center">
            <li class="page-item"
                :class="{ disabled: currentPage === 1 }"
                @click="emit('page-change', currentPage - 1)">
                <a class="page-link" href="#" @click.prevent>Назад</a>
            </li>

            <li class="page-item"
                v-if="currentPage - 1 > 0"
                @click="emit('page-change', currentPage - 1)">
                <a class="page-link" href="#" @click.prevent>{{ currentPage - 1 }}</a>
            </li>

            <li class="page-item active">
                <span class="page-link">{{ currentPage }}</span>
            </li>

            <li class="page-item"
                v-if="currentPage + 1 <= pagesCount"
                @click="emit('page-change', currentPage + 1)">
                <a class="page-link" href="#" @click.prevent>{{ currentPage + 1 }}</a>
            </li>

            <li class="page-item"
                v-if="currentPage + 2 <= pagesCount"
                @click="emit('page-change', currentPage + 2)">
                <a class="page-link" href="#" @click.prevent>{{ currentPage + 2 }}</a>
            </li>

            <li class="page-item"
                :class="{ disabled: currentPage === pagesCount }"
                @click="emit('page-change', currentPage + 1)">
                <a class="page-link" href="#" @click.prevent>Вперёд</a>
            </li>
        </ul>
    </nav>
</template>
