computed: {
uploadUrl: function () {
return baseUrl + this.folderId;
// 返回基础的请求地址和文件夹id拼接的请求地址
// 实例:   "/upload/huejiw95ec16147a3965b9f";
},
// 上传的文件请求头,如果不需要请求头,可以不设置这个属性
uploadHeader: function () {
if (authorization) {
// authorization是一个全局变量,挂载在window上的
return {
Authorization: "Bearer " + authorization.token,
};
} else return {};
}
}
