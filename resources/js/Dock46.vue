<script setup lang="ts">
import Ship45 from './Ship45.vue'
defineProps<{level:number,kind?:number}>()
</script>
<template><g pointer-events="none">
 <ellipse cy="24" rx="115" ry="55" fill="#256878" stroke="#68b3ad" stroke-width="3"/>
 <path d="M-112 9Q-38-19 10-4L106-13" stroke="#9acac0" stroke-width="3" fill="none"/>
 <path d="M-81-11L-57-18-7 27-26 37Z" fill="#a7784c" stroke="#e6c185" stroke-width="3"/>
 <path d="M-70-9L-51-1M-61 0L-42 8M-51 9L-32 17M-41 18L-23 27" stroke="#5c4438" stroke-width="3"/>
 <path d="M-96-22V-72H-39V-24Z" fill="#c3a07a" stroke="#5b4140" stroke-width="3"/><path d="M-103-72L-68-94-31-71Z" fill="#5a8282" stroke="#e4bd85" stroke-width="3"/>
 <path d="M-77-21V-52H-57V-21Z" fill="#37414b"/><path d="M-91-60H-81V-49H-91Z" fill="#fdcf79"/>
 <path d="M-34-1V-61H18M-15-59V-13M17-61V-30L23-25" stroke="#8e613e" stroke-width="6" fill="none"/><path d="M-33-60L-14-13" stroke="#d4b77b" stroke-width="2"/>
 <Ship45 :kind="kind" transform="translate(45 48) scale(.64)"/>
 <g v-if="level>=2"><path d="M19-20V-63H72V-18Z" fill="#ad8d6f" stroke="#59403b" stroke-width="3"/><path d="M14-64L45-83 77-62Z" fill="#82515a"/><path d="M37-18V-41H54V-18" fill="#3a3745"/></g>
 <g v-if="level>=3"><path d="M90-8L110-17 122 2 104 12Z" fill="#b49872" stroke="#513e3c" stroke-width="3"/><path d="M98-7L124-17 127-9 105 1Z" fill="#3d4b50" stroke="#c2ac80" stroke-width="2"/></g>
</g></template>