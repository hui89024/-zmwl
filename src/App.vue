<template>
  <router-view />
  <Modal
    v-bind="dialogState"
    @confirm="handleConfirm"
    @cancel="handleCancel"
    @close="handleClose"
  />
</template>

<script setup>
import { onMounted, onUnmounted } from 'vue'
import Modal from './components/Modal.vue'
import { useDialog, $alert } from './composables/useDialog.js'
import { onAlert } from './utils/alertBus.js'

const { state: dialogState, handleConfirm, handleCancel, handleClose } = useDialog()

// 设置全局弹窗监听
let unsubscribe
onMounted(() => {
  unsubscribe = onAlert((message, title) => {
    $alert(message, title)
  })
})

onUnmounted(() => {
  if (unsubscribe) unsubscribe()
})
</script>

<style>
/* 全局样式，确保弹窗样式一致 */
@import './assets/base.css';
</style>
