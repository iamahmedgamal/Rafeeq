import base from '../vite.config.js';
export default {...base,server:{...base.server,fs:{allow:[new URL('..',import.meta.url).pathname]}}};
