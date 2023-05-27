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

export const isAdmin = () => {
    const userInfo = JSON.parse(localStorage.getItem('userInfo'))
    return userInfo && userInfo.type === 1
}
export const isShop = () => {
    const loginShop = JSON.parse(localStorage.getItem('loginShop'))
    return loginShop != null
}
export const isCustomer = () => {
    const userInfo = JSON.parse(localStorage.getItem('userInfo'))
    return userInfo && userInfo.type === 2
}
export const shop = () => {
    const loginShop = JSON.parse(localStorage.getItem('loginShop'))
    return loginShop
}