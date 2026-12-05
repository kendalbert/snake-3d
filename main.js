import * as LOGIC from './dist/logic/public.js';

const { loadModule } = window['vue3-sfc-loader'];

const options = {
  moduleCache: { vue: Vue, 'public-logic': LOGIC },
  getFile: url => fetch(url).then(res => res.text()),
  addStyle: t => document.head.append(Object.assign(document.createElement('style'), { textContent: t })),
};

const App = await loadModule('./src/display/App.vue', options);
Vue.createApp(App).mount('#app-root');
