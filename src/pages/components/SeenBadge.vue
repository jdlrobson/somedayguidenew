<script setup>
defineProps({
  seen: [Number, Boolean],
  seenL: [Number, Boolean],
  snippets: Number,
  temperature: Object,
  showCount: { type: Boolean, default: false },
  position: { type: String, default: 'top' }
})
</script>

<template>
  <span v-if="temperature" class="no noT">{{ temperature.low }} / {{ temperature.high }}°C</span>
  <span v-if="seenL" class="no noL" :class="position">✔️<span v-if="showCount">{{ seenL }}</span></span>
  <span v-if="seen" class="no" :class="position">✔️<span v-if="showCount">{{ seen }}</span></span>
  <span v-if="snippets !== undefined" class="no noSnip" :class="position">✂{{ snippets }}</span>
</template>

<style scoped>
.no {
  position: absolute;
  right: 0;
  background: yellow;
  color: black;
  width: 38px;
  height: 20px;
  padding: 4px;
  opacity: 0.8;
  font-size: 0.75rem;
  font-weight: bold;
  display: flex;
  align-items: center;
  justify-content: center;
}
.no.top {
  z-index: 10;
  top: 29px;
}
.no.bottom {
  bottom: 21px;
}
.noL {
  background: #afaff3;
}
.noL.top {
  top: 8px;
}
.noL.bottom {
  bottom: 41px;
}
.noSnip {
  background: #ccc;
}
.noSnip.bottom {
  bottom: 61px;
}
.noT {
  background: white;
  top: 0;
  z-index: 2;
  width: 90px;
}
</style>
