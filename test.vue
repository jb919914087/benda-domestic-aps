<u-table
    v-loading="loading"
    ref="billtable"
    :data="list"
    use-virtual
    :row-height="30"
    :height="600"
    :big-data-checkbox="true"
    row-key="orderNo"
    @selection-change="handleSelectionChange"
>

<u-table-column
    type="selection"
    width="50"
    align="center"
/>

<u-table-column
    label="订单号"
    align="center"
    prop="orderNo"
/>
</u-table>

 