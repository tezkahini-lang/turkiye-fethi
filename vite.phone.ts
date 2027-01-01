import { gameOutput } from './gameChunks'
import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
export default defineConfig({root:'phone',base:'./',publicDir:false,plugins:[vue()],build: {
    rollupOptions: { output: gameOutput },
 outDir:'../android/phone/build/game',emptyOutDir:true,target:['es2019','chrome79']
}})
