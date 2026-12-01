<template>
  <div class="home">
    <img class="home-banner" :src="`${BASE_URL}images/1.png`" alt="平台首页" />
  </div>
</template>

<script setup>
const BASE_URL = import.meta.env.BASE_URL
</script>
