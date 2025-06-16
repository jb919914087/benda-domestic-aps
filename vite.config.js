import {defineConfig, loadEnv} from 'vite'
import vue from '@vitejs/plugin-vue'
import {resolve} from "path";
// element+ 自动导入
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import {ElementPlusResolver} from 'unplugin-vue-components/resolvers'
const Timestamp = new Date().getTime();//随机时间戳
import { vitePluginLineCopy } from '@line-copy/vite-plugin';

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
            vitePluginLineCopy(['el-table','el-form-item','el-button'])
        ],
        resolve: {
            alias: {
                '@': resolve(__dirname, "src") // @代替src
            }
        },
        base: './',
        server: {
            host: '0.0.0.0',
            port: 4000,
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