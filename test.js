async uploadFile(params) {
    // 可以在上传之前就行文件类型和大小处理
    var formData = new FormData();
    formData.append('annex', params.file);
    console.log(params.file);
    formData.append('userid', this.sessionInfo.userid);
    formData.append('sid', this.sessionInfo.session);
    const { data: res } = await this.$http.post(
        'http://219.1:80/updheadimg',
        formData
    );
    if (res.code !== 0) {
        return this.message.error('上传头像失败');
    }
    console.log(res);
},
