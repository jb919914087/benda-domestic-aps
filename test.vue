//组件调用时start
<slot-demo>
<template v-slot:header>
  //这里v-slot：后边的值与组件内的slot的name属性对应，也就是插槽的名称。
  <div>header-text</div>
</template>
<template v-slot:footer>
  //这里v-slot：后边的值与组件内的slot的name属性对应，也就是插槽的名称。
  <div>footer-text</div>
</template>
</slot-demo>
//组件调用时end
//书写组件时start
<template>
  <div>
    <div>
      <slot name='header' />
      //这里name的值就是这个插槽的名称, <div>header-text</div>会渲染到这
    </div>
    主体
    <div>
      <slot name='footer' />
      //这里name的值就是这个插槽的名称。<div>footer-text</div>会渲染到这
    </div>
  </div>
</template>
//书写组件时end






//组件调用start
<ul>
<slot-demo :userObj="userObj">
  <template v-slot:footer="message">
    <div>{{message.userAge}}</div>
    <div>{{message.userName}}</div>
    //这里用的message是写组件时在slot标签上定义属性的映射。
  </template>
</slot-demo>
</ul>

data() {
return {
userObj: {
age: 3,
name: '张三',
},
}
},
//组件调用end
//书写组件时start
<template>
  <li>
    //这里的userObj是组件调用是传下来的prop
    <slot name='footer' :userAge="userObj.age" :userName="userObj.name" >
    </slot>
  </li>
</template>


props: {
userObj: Object,
},

//书写组件时end
