<script setup>
import {computed, ref} from 'vue'
import {useRouter, useRoute} from 'vue-router'
import {routes} from '@/Router'
import {useAppStore} from '@/Stores/App'
import Logo from './Logo.vue'
import {isShop, isAdmin, isCustomer} from '../../utils/auth'

const router = useRouter()
const route = useRoute()
const isCollapse = computed(() => useAppStore().isCollapse)
const jumpRouter = (route) => {
  router.replace({name: route.name})
}
const store = useAppStore()
window.onresize = (e) => {
  if (e.currentTarget.innerWidth < 1024) {
    store.setCollapse(true)
  } else {
    store.setCollapse(false)
  }
}

//门店客服菜单隐藏
for (const r of routes) {
  if (!r.children) {
    continue
  }
  for (const cr of r.children) {
    cr.hidden = true
  }

  for (const cr of r.children) {
    if (isAdmin()) {
      if (cr.path === "manage"
          || cr.path === "order"
          || cr.path === "protocol"
          || cr.path === "drive"

      ) {
        cr.hidden = false
      }
    }
  }

  for (const cr of r.children) {
    if (isShop()) {
      if (cr.path === "order"
          || cr.path === "drive"
          || cr.path === "advisor"
          || cr.path === "help"
          || cr.path === "promote"
      ) {
        cr.hidden = false
      }
    }
  }

  for (const cr of r.children) {
    if (isCustomer()) {
      if (cr.path === "order") {
        cr.hidden = false
      }
    }
  }

}
</script>
<template>
  <el-aside :width="isCollapse ? '64px' : '200px'" class="nav">
    <Logo :collapse="isCollapse"/>
    <el-menu
        :default-active="route.name"
        background-color="#304156"
        text-color="#f4f4f5"
        :collapse="isCollapse"
    >
      <template v-for="nav in routes">
        <template v-if="!nav.hidden">
          <!-- 当有多个子菜单 -->
          <el-sub-menu v-if="nav.children && nav.children.length > 1" :index="nav.name" :key="nav.name">
            <template #title>
              <el-icon>
                <component :is="nav.meta.icon"/>
              </el-icon>
              <span>{{ nav.meta.title }}</span>
            </template>
            <template v-for="child in nav.children" :key="child.name">
              <el-menu-item v-if="!child.hidden" :index="child.name" @click="jumpRouter(child)">
                <el-icon>
                  <component :is="child.meta.icon"/>
                </el-icon>
                <span>{{ child.meta.title }}</span>
              </el-menu-item>
            </template>
          </el-sub-menu>
          <!-- 只有一个子菜单 -->
          <el-menu-item v-else-if="nav.children.length === 1 && !nav.children[0].hidden" :index="nav.name" :key="'-' + nav.name" @click="jumpRouter(nav.children[0])">
            <el-icon>
              <component :is="nav.children[0].meta.icon"/>
            </el-icon>
            <span>{{ nav.children[0].meta.title }}</span>
          </el-menu-item>
          <!-- 没有子菜单 -->
          <el-menu-item v-else :index="nav.name" :key="'_' + nav.name" @click="jumpRouter(nav)">
            <el-icon>
              <component :is="nav.meta.icon"/>
            </el-icon>
            <span>{{ nav.meta.title }}</span>
          </el-menu-item>
        </template>
      </template>
    </el-menu>
  </el-aside>
</template>
<style lang="less" scoped>
.nav {
  background: #304156;
  min-height: 100vh;
  transition: all .5s;

  .el-menu {
    border-right: 0;
  }
}
</style>
