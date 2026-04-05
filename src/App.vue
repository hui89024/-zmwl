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
import Modal from './components/Modal.vue'
import { useDialog } from './composables/useDialog.js'

const { state: dialogState, handleConfirm, handleCancel, handleClose } = useDialog()
</script>

<style>
/* 全局样式，确保弹窗样式一致 */
@import './assets/base.css';
</style>
