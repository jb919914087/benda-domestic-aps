const TokenKey = "adminToken";

export const getToken = () => {
    return localStorage.getItem(TokenKey);
};

export const setToken = (token) => {
    return localStorage.setItem(TokenKey, token);
};

export const removeToken = () => {
    return localStorage.removeItem(TokenKey);
};

//1平台 2经销商 3门店 4客服 5门店员工
export const isAdmin = () => {
    const userInfo = JSON.parse(localStorage.getItem('userInfo'))
    return userInfo && userInfo.type === 1
}
export const isDealer = () => {
    const userInfo = JSON.parse(localStorage.getItem('userInfo'))
    return userInfo && userInfo.type === 2
}
export const isShop = () => {
    const userInfo = JSON.parse(localStorage.getItem('userInfo'))
    return userInfo && userInfo.type === 3
}
export const isCustomer = () => {
    const userInfo = JSON.parse(localStorage.getItem('userInfo'))
    return userInfo && userInfo.type === 4
}
export const isAdvisor = () => {
    const userInfo = JSON.parse(localStorage.getItem('userInfo'))
    return userInfo && userInfo.type === 5
}
export const getBrand = () => {
    const userInfo = JSON.parse(localStorage.getItem('userInfo'))
    return userInfo.brand
}
export const shop = () => {
    return JSON.parse(localStorage.getItem('loginShop'))
}
export const permissions = () => {
    return JSON.parse(localStorage.getItem('permissions'))
}
export const shopIds = () => {
    return JSON.parse(localStorage.getItem('shopIds'))
}
export const advisor = () => {
    return JSON.parse(localStorage.getItem('advisor'))
}
