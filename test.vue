<script>
import { defineComponent } from '@vue/composition-api'
import useClipboard from 'vue-clipboard3'

export default defineComponent({
  setup() {
    //对原始数据进行处理，拼接成自己需要的格式
    function clickBtn(value){
      console.log(value)
      //处理数据格式
      let Msg = '编号: '+ value.Code + '\r\n' +'名称: ' + value.Name + '\r\n' + '规格: ' + value.Spec + '\r\n' + '计量单位: ' + value.UnitName
      //调用复制操作函数
      copy(Msg)
    }

    const { toClipboard } = useClipboard()
    const copy = async (Msg) => {
      try {
        //复制
        await toClipboard(Msg)
        console.log(Msg)
        //下面可以设置复制成功的提示框等操作
        //...
      } catch (e) {
        //复制失败
        console.error(e)
      }
    }

    return { clickBtn }
  }
})
</script>

