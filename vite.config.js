import {defineConfig, loadEnv} from 'vite'
import vue from '@vitejs/plugin-vue'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import {ElementPlusResolver} from 'unplugin-vue-components/resolvers'
import { resolve } from 'path'
import { vitePluginLineCopy } from '@line-copy/vite-plugin';

const Timestamp = new Date().getTime();//随机时间戳

// https://vitejs.dev/config/
export default defineConfig(({mode}) => {
    // 获取环境配置文件
    const env = loadEnv(mode, process.cwd())
    return {
        plugins: [
            vue(),
            AutoImport({
                resolvers: [ElementPlusResolver()],
            }),
            Components({
                resolvers: [ElementPlusResolver()],
            }),
            vitePluginLineCopy(['el-select','el-button','el-input','el-form-item','el-table','el-radio'])
        ],
        resolve: {
            alias: {
                '@': resolve(process.cwd(), 'src')  // ✅ 不用 __dirname
            }
        },
        base: './',
        server: {
            host: '0.0.0.0',
            port: 80,
            proxy: {
                // 本地开发环境通过代理实现跨域，生产环境使用 nginx 转发
                "/dev-api": {
                    // target: 'https://sale.bendamotor.cn/bendaServiceWeb',
                    target: 'https://sale.bendamotor.cn/bendaServiceTestWeb',
                    // target: 'http://127.0.0.1:8060',
                    changeOrigin: true,
                    // rewrite: (path) => path.replace(/^\/dev-api/, ""),
                    rewrite: path => path.replace(new RegExp('^' + env.VITE_APP_BASE_API), '')
                }
            }
        },
        build: {
            sourcemap: false, // 输出.map文件,默认是false
            rollupOptions: {
                output: {
                    chunkFileNames: `static/js/[name].[hash].${Timestamp}.js`,
                    entryFileNames: `static/js/[name].[hash].${Timestamp}.js`,
                    assetFileNames: `static/[ext]/[name].[hash].${Timestamp}.[ext]`,
                },
            }
        },
    }
})