import axios from 'axios';

/**
 * 配置-AXIOS
 * @param {number} retry - 重连次数
 * @param {number} retryDelay - 重连时间间隔
 * @param {number} axiosConfig - axios配置
 */

const $Axios = ({ retry = Infinity, retryDelay = 1000, ...axiosConfig }) => {
  const _axios = axios.create(axiosConfig);
  // @ts-ignore
  _axios.defaults.retry = retry;
  // @ts-ignore
  _axios.defaults.retryDelay = retryDelay;
  _axios.interceptors.request.use(async (request: any) => {
    // 语言参数
    request.headers['Accept-Language'] = 'zh-TW';
    return request;
  });

  _axios.interceptors.response.use(
    async (response: any) => {
      if (+response.data?.code === 401) {
        return response.data;
      }
      if (response.data instanceof Blob) {
        return new Promise((resolve: any, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader?.result === 'string') {
              try {
                const data = JSON.parse(reader?.result);
                resolve({ ...response, data, code: 500 });
              } catch {
                resolve({ ...response, data: response.data, code: 200 });
              }
            } else {
              resolve({ ...response, data: response.data, code: 200 });
            }
          };
          reader.readAsText(response.data);
        });
      }
      const { code = 500, message = 'http response error', data } = response.data || {};
      return {
        code,
        message,
        data,
        headers: response.headers,
      } as any;
    }
  );
  return _axios;
};

const $axios = $Axios({});
export { $axios };
